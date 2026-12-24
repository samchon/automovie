import type { IPngTexels } from "../raster-processing/IPngTexels";

/**
 * Decode an image file of any format the browser knows, such as JPEG or WebP,
 * into straight RGBA bytes with the rows from the top. The orientation a
 * photograph states is applied, and its colour profile is not. The drawing area
 * stores premultiplied colour, so a pixel that is partly transparent keeps its
 * colour to the steps its alpha leaves, and a clear one becomes black.
 */
export async function decodePlatformImage(
  bytes: Uint8Array<ArrayBuffer>,
): Promise<IPngTexels> {
  if (
    typeof createImageBitmap === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  )
    throw new Error("It is not a PNG file, and this host decodes no other");
  const bitmap: ImageBitmap = await createImageBitmap(new Blob([bytes]), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
    imageOrientation: "from-image",
  });
  try {
    const { width, height }: ImageBitmap = bitmap;
    const context: OffscreenCanvasRenderingContext2D | null =
      new OffscreenCanvas(width, height).getContext("2d");
    if (context === null) throw new Error("The host has no drawing area");
    context.drawImage(bitmap, 0, 0);
    const { data }: ImageData = context.getImageData(0, 0, width, height);
    return {
      width,
      height,
      data: new Uint8Array(data.buffer, data.byteOffset, data.length),
    };
  } finally {
    bitmap.close();
  }
}
