import type { IPhotoMarks } from "./IPhotoMarks";
import type { IPhotoFace } from "./runtime";

/** Editable confirmed marks and selected face landmarks in oriented photo pixels. */
export interface IPhotoObservation extends IPhotoMarks {
  face: IPhotoFace | null;
}
