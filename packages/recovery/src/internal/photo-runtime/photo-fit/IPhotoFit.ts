import type { IPhotoModel } from "./tensor/IPhotoModel";

export interface IPhotoFit {
  model: IPhotoModel;
  front: number[];
  paired: number[];
}
