import type * as THREE from "three";

/** The longest side of the canvas into which the browser draws an image. */
const SIDE: number = 64;

/**
 * The texels of a texture's smallest level of detail, or null when there are
 * none to read: a texture still loading, in a compressed format, from another
 * origin, or on the graphics device alone. An image of the browser is drawn
 * small for this, since only its mean is asked for.
 */
export function readInspectorTexturePixels(
  texture: THREE.Texture,
): IReadInspectorTexturePixelsResult | null {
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
    // A canvas gives back no image of another origin and draws none that failed.
    return null;
  }
}

/** Texels as given, when each channel is a byte or a plain number. */
function readData(
  data: unknown,
  texels: number,
): IReadInspectorTexturePixelsResult | null {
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

/** Whether a texture's image has a size. */
function isSized(image: unknown): image is ISized {
  return (
    typeof image === "object" &&
    image !== null &&
    typeof (image as Partial<ISized>).width === "number" &&
    typeof (image as Partial<ISized>).height === "number"
  );
}

interface ISized {
  readonly width: number;
  readonly height: number;
  readonly data?: unknown;
}

interface IReadInspectorTexturePixelsResult {
  /** The channels of each texel after another. */
  readonly data: Uint8Array | Uint8ClampedArray | Float32Array;

  /** Channels of one texel. */
  readonly channels: number;
}
