import type { IMarks } from "./IMarks";
import type { Orientation } from "./Orientation";

export interface IPhotoMarks {
  type: Orientation;
  marks: IMarks;
}
