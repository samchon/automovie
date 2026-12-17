import type { Orientation } from "./photoMarks";

export interface IPhotoImage {
  type: Orientation;
  image: Blob;
}
