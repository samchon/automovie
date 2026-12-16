import type { IPhotoFitRequest } from "./IPhotoFitRequest";
import type { IMarks } from "./photoMarks";
import type { IPhotoDetection } from "./runtime";
import type { IPhotoImage } from "./IPhotoImage";
import type { IPhotoReader } from "./IPhotoReader";

export interface IPhotoRequest extends Omit<IPhotoFitRequest, "views"> {
  images: readonly IPhotoImage[];
  /** Recovery opens and closes its own session unless a reader is supplied. */
  reader?: IPhotoReader;
  /** Same-origin model directory for the built-in reader. */
  models?: string;
  signal?: AbortSignal;
  /** Return confirmed marks in oriented photo pixels. Omit occluded sites. */
  confirm(detection: IPhotoDetection, index: number): IMarks | Promise<IMarks>;
}
