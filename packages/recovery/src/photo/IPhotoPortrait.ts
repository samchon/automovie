import type { IFaceModel, IPhotoRegion } from "./runtime";

export interface IPhotoPortrait {
  /** Zero-based index of a neutral front view. */
  index: number;
  /** Face crop in oriented photo pixels. */
  region: IPhotoRegion;
  /** Optional synthetic corrections from loadFaceFit. */
  model?: IFaceModel;
}
