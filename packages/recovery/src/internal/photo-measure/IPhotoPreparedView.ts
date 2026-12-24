import type { AutoMovieVector3Tuple, IAutoMovieRecoveryPhotoView } from "@automovie/interface";

import type { IPhotoRow } from "./IPhotoRow";

/** One admitted photo with its marked lengths. */
export interface IPhotoPreparedView {
  readonly rows: readonly IPhotoRow[];
  readonly levels: ReadonlyMap<string, IAutoMovieRecoveryPhotoView.ILevel>;
  readonly reference: IAutoMovieRecoveryPhotoView.IReference | null;

  /** Direction of the image's lower side in the subject's frame. */
  readonly down: AutoMovieVector3Tuple;
}
