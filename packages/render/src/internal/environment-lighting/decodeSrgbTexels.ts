import * as THREE from "three";

/**
 * Turn the sRGB values of a texture with more than 8 bits a sample into linear
 * ones, at their own depth.
 *
 * The device decodes sRGB for bytes only and reads any other sample as it is.
 * The decoded image is made once for all textures over the same image, and a
 * texture that already shows it is left alone. Alpha is not encoded and stays.
 *
 * @throws When the samples are not half or whole floats in memory.
 */
export function decodeSrgbTexels(texture: THREE.Texture): void {
  const { source }: THREE.Texture = texture;
  let linear: THREE.Texture["source"] | undefined = LINEAR_SOURCES.get(source);
  if (linear === undefined) {
    const { data, width, height } = source.data as {
      data?: ArrayLike<number>;
      width: number;
      height: number;
    };
    if (data instanceof Uint16Array && texture.type === THREE.HalfFloatType)
      linear = new THREE.TextureSource({
        data: decode(
          data,
          data.length / (width * height),
          THREE.DataUtils.fromHalfFloat,
          THREE.DataUtils.toHalfFloat,
        ),
        width,
        height,
      });
    else if (data instanceof Float32Array && texture.type === THREE.FloatType)
      linear = new THREE.TextureSource({
        data: decode(
          data,
          data.length / (width * height),
          (value: number): number => value,
          (value: number): number => value,
        ),
        width,
        height,
      });
    else
      throw new Error(
        `The sRGB values of the environment image "${texture.name}" are neither bytes nor floats in memory.`,
      );
    linear.needsUpdate = true;
    LINEAR_SOURCES.set(source, linear);
    LINEAR_SOURCES.set(linear, linear);
  }
  texture.source = linear;
}

/** Decode every sample of an image but its alpha. */
function decode<T extends Uint16Array | Float32Array>(
  data: T,
  channels: number,
  read: (sample: number) => number,
  write: (value: number) => number,
): T {
  const decoded: T = data.slice() as T;
  for (let i: number = 0; i < decoded.length; ++i)
    if (i % channels !== 3)
      decoded[i] =
        write(THREE.MathUtils.clamp(toLinear(read(data[i]!)), 0, 65504));
  return decoded;
}

/**
 * The light of an sRGB value, continued beyond white.
 *
 * @reference IEC 61966-2-1:1999, the transfer function of sRGB.
 */
function toLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

const LINEAR_SOURCES: WeakMap<
  THREE.Texture["source"],
  THREE.Texture["source"]
> = new WeakMap();
