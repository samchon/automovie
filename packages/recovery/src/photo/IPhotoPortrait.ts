import type { IPhotoNeutralViews } from "./IPhotoNeutralViews";
import type { IFaceModel } from "./runtime";

export interface IPhotoPortrait extends IPhotoNeutralViews.IView {
  /** Fill omitted fields only. Confirm open eyes, relaxed features and unmirrored views. */
  neutral?: IPhotoNeutralViews;
  /** Optional synthetic corrections from loadFaceFit. */
  model?: IFaceModel;
}
