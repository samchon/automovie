import type { IPhotoHairReading } from "../../../internal/photo-runtime/photo-hair/IPhotoHairReading";

/** The visible hair of a photo. */
export interface IPhotoHairResult {
  /** Its colour and bounds, or null when no opaque hair was found. */
  reading: IPhotoHairReading | null;

  /** 1 for each hair pixel of the photo, row by row from the top, else 0. */
  mask: Uint8Array;
}
