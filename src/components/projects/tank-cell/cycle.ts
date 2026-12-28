/**
 * Robot cycle for the passivation tank cell concept.
 *
 * Joint angles are the design's own named poses (pick_slide, top_tank1, dip_tank1_straight, dip_tank1,
 * dip_tank1_other_tilt). They were calculated for the model, not taught on or read from a real robot.
 */
export type Joints = readonly [j1: number, j2: number, j3: number, j4: number, j5: number, j6: number];

/** Pose the exported mesh was saved in (dip_tank1). */
export const REST: Joints = [-120, 35.282, 3.894, 0, 35.823, 0];

const onSlide: Joints = [-150, 39.818, -29.783, 0, 79.965, 0];
const aboveSlide: Joints = [-150, 40.095, -34.611, 0, 84.516, 0];
const aboveTank: Joints = [-120, 40.095, -34.611, 0, 84.516, 0];
const inTank: Joints = [-120, 46.226, -15.069, 0, 58.843, 0];
const tiltOut = (j6: number): Joints => [-120, 35.282, 3.894, 0, 35.823, j6];
const tiltIn = (j6: number): Joints => [-120, 61.871, -40.207, 0, 83.335, j6];

export const steps: ReadonlyArray<{ label: string; to: Joints }> = [
  { label: "Lift the drum off the slide", to: aboveSlide },
  { label: "Swing to tank 1", to: aboveTank },
  { label: "Lower into the bath", to: inTank },
  { label: "Tilt 15° one way", to: tiltOut(30) },
  { label: "Rotate the drum", to: tiltOut(-30) },
  { label: "Tilt 15° the other way", to: tiltIn(30) },
  { label: "Rotate the drum", to: tiltIn(-30) },
  { label: "Straighten", to: inTank },
  { label: "Raise clear of the rim", to: aboveTank },
  { label: "Hold to drain", to: aboveTank },
  { label: "Swing back", to: aboveSlide },
  { label: "Lower onto the slide", to: onSlide },
];

export const STEP_SECONDS = 2;
export const CYCLE_SECONDS = steps.length * STEP_SECONDS;

/** Smoothly interpolated joint angles (degrees) at `time` seconds into the cycle. */
export function poseAt(time: number): { step: number; joints: Joints } {
  const p = Math.min(Math.max(time, 0) / STEP_SECONDS, steps.length);
  const step = Math.min(Math.floor(p), steps.length - 1);
  const u = p - step;
  const s = u * u * (3 - 2 * u);
  const from = step === 0 ? onSlide : steps[step - 1].to;
  const joints = from.map((v, i) => v + (steps[step].to[i] - v) * s) as unknown as Joints;
  return { step, joints };
}
