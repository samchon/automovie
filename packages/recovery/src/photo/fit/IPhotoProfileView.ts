import type { IPhotoSilhouette } from "../runtime/structures/IPhotoSilhouette";
import type { IPhotoFaceMarks } from "./IPhotoFaceMarks";

/** A single aligned view, without the original file or any UI state. */
export interface IPhotoProfileView {
  /** The view's name in the silhouette model, such as `front` or `side`. */
  type: string;
  marks: Pick<IPhotoFaceMarks, "levels">;
  silhouette?: IPhotoSilhouette | null;
}
