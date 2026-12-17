import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../IHumanLimbKey";

/** A fit seed, with its wrist in key coordinates for a material contact. */
export interface IFittedHumanLimbKey extends NonNullable<IHumanLimbKey["fitted"]> {
  /** World knee relative to the hip and the original solver-side branch. */
  shin?: { relative: IAutoMovieVector3; seed: IAutoMovieSwivelSeed };
  /** Continue a missed material key from the neighbouring contact. */
  continueShin?: (
    adjacent: NonNullable<IFittedHumanLimbKey["shin"]>,
  ) => IAutoMovieResult<IFittedHumanLimbKey, IAutoMovieMotionError, null> | undefined;
  /** Refit a straight key toward its neighbours' swivel, in degrees. */
  continueSwivel?: (
    swivel: number,
  ) => IAutoMovieResult<IFittedHumanLimbKey, IAutoMovieMotionError, null>;
}
