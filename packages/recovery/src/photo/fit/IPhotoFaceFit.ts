import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IPhotoFaceEstimate } from "./IPhotoFaceEstimate";

/** The editable head and only those fields changed by observations. */
export interface IPhotoFaceFit {
  head: IAutoMovieHumanHeadIdentity;
  estimates: IPhotoFaceEstimate[];
}
