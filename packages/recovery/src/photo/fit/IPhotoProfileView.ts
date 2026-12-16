import type { IPhotoSilhouette } from "../runtime/structures/IPhotoSilhouette";
import type { IPhotoFaceMarks } from "./IPhotoFaceMarks";

/** A single aligned view, without the original file or any UI state. */
export interface IPhotoProfileView {
  type: "front" | "side";
  marks: Pick<IPhotoFaceMarks, "levels">;
  silhouette?: IPhotoSilhouette | null;
}
