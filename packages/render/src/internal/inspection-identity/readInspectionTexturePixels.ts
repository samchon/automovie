import type * as THREE from "three";

/** The longest side of the canvas into which a browser image is downsampled. */
const SIDE: number = 64;

/**
 * Read the texels of a texture's smallest level of detail, or `null` when
 * unavailable (loading, compressed, cross-origin or GPU-only).
 */
export function readInspectionTexturePixels(
  texture: THREE.Texture,
): {
  readonly data: Uint8Array | Uint8ClampedArray | Float32Array;
  readonly channels: number;
} | null {
  if ("isCompressedTexture" in texture) return null;
  const image: unknown = texture.mipmaps?.at(-1) ?? texture.image;
  if (!isSized(image) || image.width * image.height === 0) return null;
  if ("data" in image) return readData(image.data, image.width * image.height);
  if (typeof OffscreenCanvas === "undefined") return null;
  const width: number = Math.min(image.width, SIDE);
  const height: number = Math.min(image.height, SIDE);
  try {
    const context: OffscreenCanvasRenderingContext2D | null =
      new OffscreenCanvas(width, height).getContext("2d", {
        willReadFrequently: true,
      });
    if (context === null) return null;
    context.drawImage(image as CanvasImageSource, 0, 0, width, height);
    return {
      data: context.getImageData(0, 0, width, height).data,
      channels: 4,
    };
  } catch {
    return null;
  }
}

function readData(
  data: unknown,
  texels: number,
): {
  readonly data: Uint8Array | Uint8ClampedArray | Float32Array;
  readonly channels: number;
} | null {
  if (
    !(
      data instanceof Uint8Array ||
      data instanceof Uint8ClampedArray ||
      data instanceof Float32Array
    )
  )
    return null;
  const channels: number = data.length / texels;
  return channels === 1 || channels === 2 || channels === 3 || channels === 4
    ? { data, channels }
    : null;
}

function isSized(image: unknown): image is {
  readonly width: number;
  readonly height: number;
  readonly data?: unknown;
} {
  return (
    typeof image === "object" &&
    image !== null &&
    typeof (image as { width?: unknown }).width === "number" &&
    typeof (image as { height?: unknown }).height === "number"
  );
}
