import type { IAutoMovieMotionHumanWorkoutKind } from "@automovie/interface";

/**
 * A hanging kind: both hands grip the bar.
 */
export function createWorkoutHangingKind(
  reps: number,
  route: IAutoMovieMotionHumanWorkoutKind["route"],
): IAutoMovieMotionHumanWorkoutKind {
  return {
    base: "hanging",
    anchor: "bar",
    pin: ["gripLeft", "gripRight"],
    supports: [
      { part: "leftHand", kind: "grip", prop: true },
      { part: "rightHand", kind: "grip", prop: true },
    ],
    enter: 1,
    count: reps,
    route,
  };
}
