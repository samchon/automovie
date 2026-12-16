import type { IPhotoRegion } from "../../../photo/runtime/structures/IPhotoRegion";
import type { IPhotoSize } from "./IPhotoSize";

/**
 * Resample a region of a decoded photo into fresh RGBA pixels.
 *
 * @param bitmap The decoded, oriented photo.
 * @param region The region to read.
 * @param size The pixels to produce, no larger than the region.
 * @returns The pixels.
 * @throws {Error} When the browser offers no 2D canvas.
 */
export function drawPhotoRegion(
  bitmap: ImageBitmap,
  region: IPhotoRegion,
  size: IPhotoSize,
): ImageData {
  const canvas: OffscreenCanvas = new OffscreenCanvas(size.width, size.height);
  const context: OffscreenCanvasRenderingContext2D | null = canvas.getContext(
    "2d",
    { willReadFrequently: true },
  );
  if (context === null) throw new Error("The browser offers no 2D canvas");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    region.left,
    region.top,
    region.width,
    region.height,
    0,
    0,
    size.width,
    size.height,
  );
  return context.getImageData(0, 0, size.width, size.height);
}
