import type { IAutoMovieErrorBase } from "@automovie/interface";

import { bakedFile } from "../../stage/bakedFile";
import { type IMountedView, mountView } from "../../stage/mountView";
import type { IPreparedMotion } from "../runtime/IPreparedMotion";
import { drawMotion } from "../runtime/drawMotion";
import { advanceMotionClock } from "./advanceMotionClock";

/** One example on a canvas, playing or standing. */
export interface IMotionView extends Omit<IMountedView, "redraw"> {
  readonly findings: readonly IAutoMovieErrorBase[];
  readonly checks: readonly string[];
  /** Length of the example, seconds. */
  readonly duration: number;

  /** Play on from the shown second, or stand there. */
  play(on: boolean): void;

  /** Show a second. */
  seek(second: number): void;
}

/**
 * Fetch a prepared example and draw it on a canvas of the page's one renderer.
 *
 * @param id The example.
 * @param canvas Where it is shown.
 * @param shown Hears every second that is shown.
 * @returns The view, standing at the first second.
 */
export async function mountMotion(
  id: string,
  canvas: HTMLCanvasElement,
  shown?: (second: number) => void,
  signal?: AbortSignal,
): Promise<IMotionView> {
  signal?.throwIfAborted();
  const prepared = await bakedFile.load<IPreparedMotion>("motions", id, signal);
  signal?.throwIfAborted();
  const { scene, duration, place, dispose, findings } = drawMotion(prepared);

  let clock = 0;
  // drawMotion has already placed the opening frame.
  let placed = 0;
  let playing = false;
  let last: number | null = null;
  let view: IMountedView;
  try {
    view = mountView({
      canvas, scene, opening: prepared.camera, fov: 40,
      tick: (now) => {
        if (playing && last !== null) seek(advanceMotionClock(clock, (now - last) / 1000, duration));
        last = now;
      },
    });
  } catch (error) {
    dispose();
    throw error;
  }
  function seek(second: number): void {
    clock = second;
    const reached = Math.min(second, duration);
    if (reached === placed) return;
    place(reached);
    placed = reached;
    shown?.(reached);
    view.redraw();
  }
  return {
    findings,
    checks: prepared.checks,
    duration,
    play: (on) => { playing = on; },
    seek,
    turn: view.turn,
    reset: view.reset,
    unmount: () => {
      try {
        view.unmount();
      } finally {
        dispose();
      }
    },
  };
}
