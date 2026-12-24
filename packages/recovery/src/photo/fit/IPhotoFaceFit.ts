import type { IAutoMovieHumanHeadIdentity } from "@automovie/interface";

import type { IPhotoPartFit } from "../IPhotoPartFit";

/** The editable head, the fields observations changed and how they were read. */
export interface IPhotoFaceFit extends IPhotoPartFit<"lips"> {
  head: IAutoMovieHumanHeadIdentity;
}
