import type { IPhotoNeutralViews } from "./IPhotoNeutralViews";
import type { IPhotoFaceOptions } from "./fit/IPhotoFaceOptions";
import type { IFaceModel } from "./runtime";

/** The photo a head is fitted to and how its landmarks are read. */
export interface IPhotoPortrait
  extends IPhotoNeutralViews.IView, IPhotoFaceOptions {
  /** Fill omitted fields only. Confirm open eyes, relaxed features and unmirrored views. */
  neutral?: IPhotoNeutralViews;
  /** Optional synthetic corrections from loadFaceFit. */
  model?: IFaceModel;
}
