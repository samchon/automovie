import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryPhotoView } from "../contracts";

import type { IPhotoRow } from "./IPhotoRow";

/** The usable marks of one photo. */
export interface IPhotoPreparedView {
  readonly rows: readonly IPhotoRow[];
  readonly levels: ReadonlyMap<string, IAutoMovieRecoveryPhotoView.ILevel>;
  readonly reference: IAutoMovieRecoveryPhotoView.IReference | null;

  /** Direction of the image's lower side in the subject's frame. */
  readonly down: AutoMovieVector3Tuple;
}
