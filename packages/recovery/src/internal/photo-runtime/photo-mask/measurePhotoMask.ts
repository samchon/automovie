import type { IPhotoMaskExtent } from "./IPhotoMaskExtent";
import type { IPhotoMaskReading } from "./IPhotoMaskReading";

/**
 * Extent of the occupied pixel cells of a mask, in the plane of the image.
 *
 * Null when the mask reaches the edge of the image, or when the scale gives no
 * positive finite extent.
 *
 * @param unitPerPixel Length of one pixel of the working image.
 */
export function measurePhotoMask(
  reading: Pick<
    IPhotoMaskReading,
    "top" | "bottom" | "left" | "right" | "cropped"
  >,
  unitPerPixel: number,
): IPhotoMaskExtent | null {
  if (reading.cropped) return null;
  const width: number = (reading.right - reading.left + 1) * unitPerPixel;
  const height: number = (reading.bottom - reading.top + 1) * unitPerPixel;
  // Detects arithmetic overflow in the scaled extent.
  return width > 0 && height > 0 && width + height < Infinity
    ? { width, height }
    : null;
}
