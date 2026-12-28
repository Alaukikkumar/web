import {
  AmbientLight, BufferAttribute, BufferGeometry, Color, DirectionalLight, DoubleSide, Group, HemisphereLight, Matrix4, Mesh,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, SRGBColorSpace, Vector3, WebGLRenderer,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { REST, poseAt, type Joints } from "./cycle";

interface ModelPart {
  name: string;
  color: number;
  points: number[];
  corners: number[];
  at: number[][];
}

export type ViewName = "cell" | "tank" | "top";

export interface CellScene {
  setTime(seconds: number): void;
  setView(view: ViewName): void;
  zoom(factor: number): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

/** Mesh units per metre, and the robot's axis in mesh units. The scene is in metres, Z up, robot at the origin. */
const UNITS = 600;
const ROBOT = { x: 2655, y: 3105 };
/** The slide was saved run out to the operator; the cycle starts with it under the robot. */
const SLIDE_TRAVEL = 2.4;

const links = ["turret", "lower", "upper", "fore", "wrist", "flange"] as const;
const linkOf: Record<string, number> = {
  turret: 0, lower: 1, upper: 2, fore: 3, wrist: 4, flange: 5, gripper: 5, drum: 5, load: 5,
};

const views: Record<ViewName, { target: [number, number, number]; from: [number, number, number]; span: number }> = {
  cell: { target: [0, -0.55, 0.45], from: [-0.42, -0.74, 0.62], span: 9.4 },
  tank: { target: [0.85, -1.45, 0.95], from: [0.5, -0.72, 0.62], span: 3.8 },
  top: { target: [0, -0.3, 0], from: [0, -0.02, 1], span: 9.8 },
};

/** World matrix of each link for the given joint angles. */
function forward([j1, j2, j3, j4, j5, j6]: Joints): Matrix4[] {
  const rad = Math.PI / 180;
  const move = (x: number, z: number) => new Matrix4().makeTranslation(x, 0, z);
  const joints = [
    move(0, 0.75).multiply(new Matrix4().makeRotationZ((60 + j1) * rad)),
    move(0.312, 0.42).multiply(new Matrix4().makeRotationY(j2 * rad)),
    move(0, 1.075).multiply(new Matrix4().makeRotationY(j3 * rad)),
    move(0.4, 0.225).multiply(new Matrix4().makeRotationX(j4 * rad)),
    move(0.88, 0).multiply(new Matrix4().makeRotationY(j5 * rad)),
    move(0.195, 0).multiply(new Matrix4().makeRotationX(j6 * rad)),
  ];
  let world = new Matrix4();
  return joints.map((joint) => (world = world.clone().multiply(joint)));
}

function undelta(values: number[], stride: number) {
  const out = values.slice();
  for (let i = stride; i < out.length; i++) out[i] += out[i - stride];
  return out;
}

function buildGeometry(part: ModelPart) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(undelta(part.points, 3)), 3));
  geometry.setIndex(undelta(part.corners, 1));
  const creased = toCreasedNormals(geometry, 0.6);
  geometry.dispose();
  return creased;
}

export async function createCellScene(host: HTMLElement, modelUrl: string, signal: AbortSignal): Promise<CellScene> {
  const response = await fetch(modelUrl, { signal });
  if (!response.ok) throw new Error(`Model request failed: ${response.status}`);
  const parts = (await response.json()) as ModelPart[];
  signal.throwIfAborted();

  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "display:block;width:100%;height:100%";
  host.appendChild(canvas);

  const scene = new Scene();
  scene.add(new HemisphereLight(0xffffff, 0x59626a, 1.7), new AmbientLight(0xffffff, 0.35));
  const sun = new DirectionalLight(0xffffff, 2.4);
  sun.position.set(-4, -5, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 20 });
  scene.add(sun);

  const floor = new Mesh(new PlaneGeometry(14, 14), new ShadowMaterial({ opacity: 0.28 }));
  floor.position.z = -0.002;
  floor.receiveShadow = true;
  scene.add(floor);

  // Mesh units → metres, robot axis at the origin.
  const toWorld = new Matrix4().makeScale(1 / UNITS, 1 / UNITS, 1 / UNITS).multiply(new Matrix4().makeTranslation(-ROBOT.x, -ROBOT.y, 0));
  const restInverse = forward(REST).map((matrix) => matrix.invert());
  const linkGroups = links.map(() => {
    const group = new Group();
    group.matrixAutoUpdate = false;
    scene.add(group);
    return group;
  });

  const waterGeometry = new PlaneGeometry(468, 540).translate(268, 304, 417);
  const waterMaterial = new MeshStandardMaterial({ color: 0x8cc6d4, transparent: true, opacity: 0.72, roughness: 0.15, side: DoubleSide });

  for (const part of parts) {
    const geometry = buildGeometry(part);
    const wireMesh = part.name === "fence" || part.name === "gate";
    const metal = part.name === "drum" || part.name === "tunnel" || part.name === "carriage";
    const material = new MeshStandardMaterial({
      // Dark steel is lifted slightly so the fence stays readable on the dark theme.
      color: part.color === 0x3d454c ? new Color(0x68737c) : new Color(part.color),
      roughness: metal ? 0.42 : 0.68,
      metalness: metal ? 0.35 : 0.05,
      side: part.name === "drum" ? DoubleSide : undefined,
      // The fence is wire mesh, exported as flat panels: draw it see-through.
      transparent: wireMesh,
      opacity: wireMesh ? 0.34 : 1,
      depthWrite: !wireMesh,
    });
    const link = linkOf[part.name];
    for (const elements of part.at) {
      const world = toWorld.clone().multiply(new Matrix4().fromArray(elements));
      if (part.name === "carriage") world.premultiply(new Matrix4().makeTranslation(0, SLIDE_TRAVEL, 0));
      if (link !== undefined) world.premultiply(restInverse[link]);
      const mesh = new Mesh(geometry, material);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(world);
      mesh.castShadow = !wireMesh;
      if (wireMesh) mesh.renderOrder = 2; // after the water
      mesh.receiveShadow = part.name !== "drum";
      (link === undefined ? scene : linkGroups[link]).add(mesh);
      if (part.name === "tank") {
        const water = new Mesh(waterGeometry, waterMaterial);
        water.matrixAutoUpdate = false;
        water.matrix.copy(world);
        scene.add(water);
      }
    }
  }

  const camera = new PerspectiveCamera(32, 1, 0.1, 80);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.enableZoom = false; // the wheel and pinch belong to the page; zoom has its own buttons
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.49;
  // One finger sideways turns the model, one finger up or down still scrolls the page.
  canvas.style.touchAction = "pan-y";

  let frame = 0;
  let visible = true;
  let disposed = false;
  let view: ViewName = "cell";
  let zoomed = 1;

  const draw = () => {
    frame = 0;
    if (disposed || !visible) return;
    if (controls.update()) request();
    renderer.render(scene, camera);
  };
  const request = () => {
    if (!frame && !disposed && visible) frame = requestAnimationFrame(draw);
  };

  /** Distance at which the view's span fits the narrower side of the canvas. */
  const distance = () => {
    const half = Math.tan((camera.fov * Math.PI) / 360);
    return (views[view].span / 2 / (half * Math.min(1, camera.aspect * 0.8))) * zoomed;
  };
  const applyDistance = () => {
    const offset = camera.position.clone().sub(controls.target).setLength(distance());
    camera.position.copy(controls.target).add(offset);
    request();
  };
  const setView = (next: ViewName) => {
    view = next;
    zoomed = 1;
    controls.target.set(...views[next].target);
    camera.position.copy(controls.target).add(new Vector3(...views[next].from));
    applyDistance();
  };

  const resize = () => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    applyDistance();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  controls.addEventListener("change", request);
  canvas.addEventListener("webglcontextrestored", request);

  const setTime = (seconds: number) => {
    forward(poseAt(seconds).joints).forEach((matrix, i) => {
      linkGroups[i].matrix.copy(matrix);
      linkGroups[i].matrixWorldNeedsUpdate = true;
    });
    request();
  };

  setView("cell");
  resize();
  setTime(0);

  return {
    setTime,
    setView,
    zoom(factor) {
      zoomed = Math.min(1.6, Math.max(0.35, zoomed * factor));
      applyDistance();
    },
    setVisible(next) {
      visible = next;
      request();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        if (object instanceof Mesh) {
          object.geometry.dispose();
          (object.material as MeshStandardMaterial).dispose();
        }
      });
      renderer.dispose();
      canvas.remove();
    },
  };
}
