import type { IAutoMovieInspectionPick } from "@automovie/interface";

import type { IInstanceInspection } from "./IInstanceInspection";

/** Pick results and any observed managed sources at the same placement. */
export interface IFramePicks extends IInstanceInspection {
  readonly picks: IAutoMovieInspectionPick[];
}
