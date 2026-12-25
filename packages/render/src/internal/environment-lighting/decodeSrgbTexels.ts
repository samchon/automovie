import * as THREE from "three";

import { decodeSrgb } from "../raster-processing/decodeSrgb";
import type { ISymbolTag } from "../scene-assembly/ISymbolTag";
import { createSymbolTag } from "../scene-assembly/createSymbolTag";

/**
 * Turn the sRGB values of a texture with more than 8 bits a sample into linear
 * ones, at their own depth.
 *
 * The device decodes sRGB for bytes only and reads any other sample as it is.
 * The decoded image takes the place of the texture's own, so a texture that is
 * bound again, and a clone of it, are left alone. Alpha is not encoded and stays.
 *
 * @throws When the samples are not half or whole floats in memory.
 */
export function decodeSrgbTexels(texture: THREE.Texture): void {
  const { source }: THREE.Texture = texture;
  if (DECODED.has(source)) return;
  const { data, width, height } = source.data as {
    data?: ArrayLike<number>;
    width: number;
    height: number;
  };
  let linear: Uint16Array | Float32Array;
  if (data instanceof Uint16Array && texture.type === THREE.HalfFloatType)
    linear = decode(
      data,
      data.length / (width * height),
      THREE.DataUtils.fromHalfFloat,
      THREE.DataUtils.toHalfFloat,
    );
  else if (data instanceof Float32Array && texture.type === THREE.FloatType)
    linear = decode(
      data,
      data.length / (width * height),
      (value: number): number => value,
      (value: number): number => value,
    );
  else
    throw new Error(
      `The sRGB values of the environment image "${texture.name}" are neither bytes nor floats in memory.`,
    );
  texture.source = new THREE.TextureSource({ data: linear, width, height });
  texture.source.needsUpdate = true;
  DECODED.add(texture.source);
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
        write(THREE.MathUtils.clamp(decodeSrgb(read(data[i]!)), 0, 65504));
  return decoded;
}

/** Marker on decoded texture sources, whatever their scene states of the file. */
const DECODED: ISymbolTag<THREE.Texture["source"]> = createSymbolTag(
  "automovieDecodedSrgbSource",
);
