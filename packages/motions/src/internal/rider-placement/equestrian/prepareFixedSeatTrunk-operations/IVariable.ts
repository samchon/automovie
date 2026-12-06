import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { FixedSeatJoints } from "../FixedSeatJoints";
import type { prepareFixedSeatHarmonic } from "../prepareFixedSeatHarmonic";
import type { prepareFixedSeatHarmonicBest } from "../prepareFixedSeatHarmonicBest";
import type { Trunk } from "./Trunk";

/**
 * One clinical axis of an ancestor of either requested shoulder: its range,
 * the middle of its range, the writer and reader of its coordinate, and the
 * harmonic readers of its half width.
 */
export interface IVariable {
  bone: Trunk;
  range: IAutoMovieAngleRange;
  middle: number;
  turn: (joints: FixedSeatJoints, degrees: number) => void;
  read: (joints: FixedSeatJoints) => number;
  harmonic: ReturnType<typeof prepareFixedSeatHarmonic>;
  best: ReturnType<typeof prepareFixedSeatHarmonicBest>;
}
