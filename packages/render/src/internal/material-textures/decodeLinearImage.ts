import * as THREE from "three";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";

/**
 * Decode an OpenEXR or Radiance file into half floats with the rows from the top,
 * or return null for bytes of another format.
 *
 * The samples are linear light already, which the colour space of the texture
 * says, so no slot decodes them again.
 */
export function decodeLinearImage(
  bytes: Uint8Array<ArrayBuffer>,
): THREE.DataTexture | null {
  const format: typeof FORMATS[number] | undefined = FORMATS.find(
    ({ signature }): boolean =>
      signature.every((value: number, i: number): boolean => bytes[i] === value),
  );
  if (format === undefined) return null;
  const { width, height, data }: Partial<THREE.DataTextureLoaderTexData> =
    format.parse(bytes.buffer);
  if (
    width === undefined ||
    height === undefined ||
    !(data instanceof
    Uint16Array)
  )
    throw new Error("The file holds no picture of red, green and blue");
  const row: number = width * 4;
  if (format.upward)
    for (
      let low: number = 0, high: number = height -
      1;
      low < high;
      ++low, --high
    ) {
      const kept: Uint16Array = data.slice(low * row, (low + 1) * row);
      data.copyWithin(low * row, high * row, (high + 1) * row);
      data.set(kept, high * row);
    }
  const texture: THREE.DataTexture = new THREE.DataTexture(
    data as Uint16Array<ArrayBuffer>,
    width,
    height,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  return texture;
}

/** Each format by its first bytes; an upward one is given with its last row first. */
const FORMATS: readonly {
  readonly signature: readonly number[];
  readonly upward: boolean;
  readonly parse: (
    file: ArrayBuffer,
  ) => Partial<THREE.DataTextureLoaderTexData>;
}[] = [
  {
    signature: [0x76, 0x2f, 0x31, 0x01],
    upward: true,
    parse: (file: ArrayBuffer): Partial<THREE.DataTextureLoaderTexData> =>
      new EXRLoader().parse(file),
  },
  {
    // "#?", before the name of the program.
    signature: [0x23, 0x3f],
    upward: false,
    parse: (file: ArrayBuffer): Partial<THREE.DataTextureLoaderTexData> =>
      new HDRLoader().parse(file),
  },
];
