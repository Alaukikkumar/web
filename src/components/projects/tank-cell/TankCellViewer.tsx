"use client";

import { Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DemoBadge } from "@/components/ui/Primitives";
import { useInView, useReducedMotion } from "@/lib/hooks";
import { cn, pad } from "@/lib/utils";
import { CYCLE_SECONDS, poseAt, steps } from "./cycle";
import { tankCell } from "./content";
import type { CellScene, ViewName } from "./scene";

const viewButtons: Array<{ name: ViewName; label: string }> = [
  { name: "cell", label: "Cell" },
  { name: "tank", label: "Tank 1" },
  { name: "top", label: "Top" },
];

const iconButton =
  "grid size-11 flex-none place-items-center border border-line-strong text-fg transition-colors hover:border-fg hover:bg-hover disabled:opacity-40";

/** Interactive 3D view of the passivation tank cell. three.js and the model load only when it nears the screen. */
export function TankCellViewer() {
  const [frameRef, near] = useInView<HTMLDivElement>({ rootMargin: "300px", once: true });
  const [stageRef, onScreen] = useInView<HTMLDivElement>();
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CellScene | null>(null);
  const timeRef = useRef(0);
  const reducedMotion = useReducedMotion();

  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [wantsPlay, setWantsPlay] = useState<boolean | null>(null);
  const [time, setTime] = useState(0);
  const [view, setView] = useState<ViewName>("cell");

  const playing = wantsPlay ?? !reducedMotion;
  const ready = status === "ready";

  const seek = useCallback((next: number) => {
    timeRef.current = next;
    sceneRef.current?.setTime(next);
    setTime(next);
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!near || !host) return;
    const abort = new AbortController();
    import("./scene")
      .then(({ createCellScene }) => createCellScene(host, tankCell.model, abort.signal))
      .then((scene) => {
        if (abort.signal.aborted) return scene.dispose();
        sceneRef.current = scene;
        setStatus("ready");
      })
      .catch(() => {
        if (!abort.signal.aborted) setStatus("failed");
      });
    return () => {
      abort.abort();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [near]);

  useEffect(() => {
    if (ready) sceneRef.current?.setVisible(onScreen);
  }, [ready, onScreen]);

  useEffect(() => {
    if (!ready || !playing || !onScreen) return;
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      // Clamp long gaps so returning to the tab does not jump the robot.
      const next = timeRef.current + Math.min(now - last, 100) / 1000;
      last = now;
      seek(next >= CYCLE_SECONDS ? 0 : next);
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [ready, playing, onScreen, seek]);

  const { step, joints } = poseAt(time);

  return (
    <div ref={frameRef} className="panel corner-marks flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-surface-2 px-3 py-2.5 sm:px-4">
        <span className="label truncate text-muted">3D / Passivation tank cell</span>
        <DemoBadge className="flex-none">Concept design</DemoBadge>
      </div>

      <div ref={stageRef} className="grid-bg relative h-[min(118vw,68svh)] sm:h-[min(62vw,72svh)] lg:h-[min(46vw,42rem)]">
        {!ready && (
          // eslint-disable-next-line @next/next/no-img-element -- static export serves pre-optimized images
          <img src={tankCell.poster} alt="" className="absolute inset-0 size-full object-contain" />
        )}
        <div
          ref={hostRef}
          role="img"
          aria-label={tankCell.alt}
          className={cn("absolute inset-0 transition-opacity duration-500", ready ? "opacity-100" : "opacity-0")}
        />
        {!ready && (
          <p role="status" className="label absolute inset-x-0 bottom-4 text-center text-muted">
            {status === "failed" ? "3D view could not start on this device — showing a still image" : "Loading 3D view"}
          </p>
        )}
        {ready && (
          <>
            <div role="group" aria-label="Camera view" className="absolute left-3 top-3 flex border border-line-strong bg-bg/80">
              {viewButtons.map(({ name, label }) => (
                <button
                  key={name}
                  type="button"
                  aria-pressed={view === name}
                  onClick={() => {
                    setView(name);
                    sceneRef.current?.setView(name);
                  }}
                  className={cn(
                    "min-h-11 px-3.5 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors",
                    view === name ? "bg-accent text-accent-ink" : "text-muted hover:text-fg",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="absolute right-3 top-3 flex flex-col gap-2">
              <button type="button" aria-label="Zoom in" className={cn(iconButton, "bg-bg/80")} onClick={() => sceneRef.current?.zoom(0.8)}>
                <Plus className="size-4" aria-hidden="true" />
              </button>
              <button type="button" aria-label="Zoom out" className={cn(iconButton, "bg-bg/80")} onClick={() => sceneRef.current?.zoom(1.25)}>
                <Minus className="size-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      <div className="border-t border-line p-3 sm:p-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            disabled={!ready}
            aria-label={playing ? "Pause animation" : "Play animation"}
            className={iconButton}
            onClick={() => setWantsPlay(!playing)}
          >
            {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
          </button>
          <button type="button" disabled={!ready} aria-label="Restart animation" className={iconButton} onClick={() => seek(0)}>
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <input
            type="range"
            min={0}
            max={CYCLE_SECONDS}
            step={0.05}
            value={time}
            disabled={!ready}
            aria-label="Position in the robot cycle"
            aria-valuetext={`Step ${step + 1} of ${steps.length}: ${steps[step].label}`}
            onChange={(event) => {
              setWantsPlay(false);
              seek(Number(event.target.value));
            }}
            className="h-11 min-w-0 flex-1 cursor-pointer accent-accent"
          />
        </div>
        <p className="mt-3 flex items-baseline gap-3 text-fg">
          <span className="label flex-none text-accent">
            {pad(step + 1)} / {pad(steps.length)}
          </span>
          {steps[step].label}
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-px border border-line bg-line sm:grid-cols-6">
          {joints.map((angle, i) => (
            <div key={i} className="flex items-baseline justify-between gap-2 bg-surface px-2.5 py-2">
              <dt className="label">J{i + 1}</dt>
              <dd className="font-mono text-xs tabular-nums text-fg">{angle.toFixed(1)}°</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Drag sideways to turn the model. Joint angles are calculated for this model, not read from a running robot.
        </p>
      </div>
    </div>
  );
}
