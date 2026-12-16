import type { IPhotoHairReading } from "../../../internal/photo-runtime/photo-hair/IPhotoHairReading";

/** A 512 by 512 segmentation and the visible hair it covers. */
export interface IPhotoHairResult {
  reading: IPhotoHairReading | null;
  mask: Uint8Array;
}
