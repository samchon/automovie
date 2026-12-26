import type { AutoMovieMotionFight } from "@automovie/motions";

export const GUARD: AutoMovieMotionFight.IStance = {
  still: 0.32, loads: 0.31, passes: 0.17, guard: 0.23,
  length: 0.43, passLift: 0.07, hipsDrop: 0.08, handArrives: 0.42,
  fist: { arrives: 0.25, out: 0.13, ahead: 0.21 },
};

export const PUNCH: AutoMovieMotionFight.ITiming = {
  winds: 0.32, finish: 0.14, settles: 0.48, elbowSpread: 5, push: 0.08, sinks: 0.1,
  hopTimes: { hops: 0.12, swapped: 0.16 },
  kickTimes: { bears: 0.3, draws: 0.26, lands: 0.28, stands: 0.33, drawLift: 0.32 },
};
