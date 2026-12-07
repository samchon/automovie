import type { IAutoMovieMotionHumanSupportTransfer } from "@automovie/interface";

/**
 * Time and named endpoints of an authored two-step transfer.
 */
export type IAdmission = Pick<
  IAutoMovieMotionHumanSupportTransfer,
  "duration" | "docking" | "from" | "to"
>;
