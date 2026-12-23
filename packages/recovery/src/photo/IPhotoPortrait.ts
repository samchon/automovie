import type { IPhotoNeutralViews } from "./IPhotoNeutralViews";

export interface IPhotoPortrait extends IPhotoNeutralViews.IView {
  /** Fill omitted fields only. Confirm open eyes, relaxed features and unmirrored views. */
  neutral?: IPhotoNeutralViews;
}
