import type { IAutoMovieMotionHumanRide } from "@automovie/interface";

import type { IHumanEquestrianRhythmStride } from "./IHumanEquestrianRhythmStride";

/** Prepare the saddle response from the gait and its lead. */
export function prepareHumanEquestrianRhythmStride(
  gait: IAutoMovieMotionHumanRide.IEquestrianStride["gait"],
  lead: IAutoMovieMotionHumanRide.IEquestrianStride["lead"],
): (phase: number, weight: number) => IHumanEquestrianRhythmStride {
  const rocking: boolean = gait === "canter" || gait === "gallop";
  const frequency: number = rocking ? 1 : 2;
  const pitch: number = gait === "walk" ? 1.5 : 2.5;
  const sign: number = lead === "right" ? -1 : 1;
  const roll: (cycle: number, weight: number, shape: number) => number = rocking
    ? (cycle, weight, shape): number => sign * weight * Math.sin(cycle) * shape
    : (): number => 0;
  return (phase: number, weight: number): IHumanEquestrianRhythmStride => {
    const cycle: number = phase * 2 * Math.PI;
    const shape: number = 1 - Math.cos(cycle);
    return {
      pitch: weight * Math.sin(frequency * cycle) * shape * pitch,
      roll: roll(cycle, weight, shape),
    };
  };
}
