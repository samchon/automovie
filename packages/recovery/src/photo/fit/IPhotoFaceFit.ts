import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IPhotoFaceEstimate } from "./IPhotoFaceEstimate";
import type { IPhotoFaceFindings } from "./IPhotoFaceFindings";

/** The editable head, the fields observations changed and how they were read. */
export interface IPhotoFaceFit extends IPhotoFaceFindings {
  head: IAutoMovieHumanHeadIdentity;

  /** Changed fields in fit order. */
  estimates: IPhotoFaceEstimate[];
}
