import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/**
 * The record of `ICourtStrokeFeetResult`'s site.
 */
export type ICourtStrokeFeetResult = {
  /**
   * The two leg placement rows.
   */
  primitives: IAutoMovieMotionHumanPrimitive[];

  /**
   * Their ordered plant windows.
   */
  contacts: IAutoMovieMotionHumanContactWindow[];
};
