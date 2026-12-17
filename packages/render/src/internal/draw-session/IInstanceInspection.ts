import type { IAutoMovieCaptureCellRecord } from "@automovie/interface";

/** Private per-view evidence, independent of the sample audit. */
export interface IInstanceInspection {
  readonly instanceInspection?: IAutoMovieCaptureCellRecord.IInspection;
}
