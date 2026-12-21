import type { IPhotoHairReading } from "./IPhotoHairReading";

/** Vertical extent of occupied pixel cells in the front view, not a strand length. */
export function projectedHairSpan(
  reading: IPhotoHairReading,
  originalRows: number,
  workingRows: number,
  mmPerPixel = 1,
): number | null {
  if (reading.cropped) return null;
  const span = (reading.bottom - reading.top +
    1) * originalRows / workingRows *
    mmPerPixel;
  // Detects arithmetic overflow in the scaled vertical hair span.
  return span > 0 && span < Infinity ? span : null;
}
