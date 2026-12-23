import { measurePhotoMask } from "../photo-mask/measurePhotoMask";
import type { IPhotoHairReading } from "./IPhotoHairReading";

/** Vertical extent of occupied pixel cells in the front view, not a strand length. */
export function projectedHairSpan(
  reading: IPhotoHairReading,
  originalRows: number,
  workingRows: number,
  mmPerPixel = 1,
): number | null {
  return (
    measurePhotoMask(reading, (originalRows / workingRows) * mmPerPixel)
      ?.height ?? null
  );
}
