import type { IAutoMovieImage } from "@automovie/interface";
import * as THREE from "three";

import { setDrawFault } from "../draw-faults/setDrawFault";
import type { IPngTexels } from "../raster-processing/IPngTexels";
import { SIGNATURE } from "../raster-processing/SIGNATURE";
import { decodePng } from "../raster-processing/decodePng";
import { decodeLinearImage } from "./decodeLinearImage";
import { decodePlatformImage } from "./decodePlatformImage";
import { nameImageProfile } from "./nameImageProfile";

/**
 * Decode an image a model carries into an RGBA texture the shot cache owns like
 * a loaded asset.
 *
 * The first bytes tell the format. A PNG of any kind is read by the package
 * itself, so its samples are exact on every host, and OpenEXR and Radiance by the
 * loaders of three.js; another format is decoded by the platform, which must know
 * it. Rows keep file order and `flipY` stays
 * false, so the first row samples at `v = 0` as glTF specifies. Pixels are not
 * colour-managed or premultiplied; the binding later chooses sRGB or linear
 * decoding. A PNG, JPEG or WebP that states other colours than those of sRGB is
 * drawn as if it did not, and its texture has the fault `texture-profile`. A file
 * of 16 bits a sample becomes a half-float texture, which a
 * linear binding filters at that depth and an sRGB binding turns to bytes.
 * Sampling defaults match a loaded image texture: linear magnification,
 * trilinear minification and generated mipmaps. PNG checksums are not
 * verified, since admission never checks one, but a short or mismatched data
 * stream rejects with the image id.
 */
export async function decodeImage(
  image: IAutoMovieImage,
): Promise<THREE.DataTexture> {
  const binary: string = atob(image.data);
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(binary.length);
  for (let i: number = 0; i < binary.length; ++i)
    bytes[i] = binary.charCodeAt(i);
  const png: boolean = SIGNATURE.every(
    (value: number, i: number): boolean => bytes[i] === value,
  );
  let texture: THREE.DataTexture;
  try {
    texture = decodeLinearImage(bytes) ?? createTexture(png
      ? await decodePng(bytes, { checksums: false, transparency: true })
      : await decodePlatformImage(bytes));
  } catch (error) {
    throw new Error(
      `Carried image "${image.id}" is not read: ${error instanceof Error ? error.message : String(error)}.`,
      { cause: error },
    );
  }
  texture.name = image.id;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  const profile: string | null = nameImageProfile(bytes);
  if (profile !== null) setDrawFault(texture, {
    code: "texture-profile",
    about: image.id,
    message: `The image "${image.id}" states ${profile}, which is not applied, so its colours are drawn as sRGB: convert the file to sRGB.`,
    category: "warning",
  });
  return texture;
}

function createTexture({ width, height, data }: IPngTexels): THREE.DataTexture {
  const deep: boolean = data instanceof Uint16Array;
  return new THREE.DataTexture(
    deep
      ? Uint16Array.from(data, (sample: number): number =>
          THREE.DataUtils.toHalfFloat(sample / 65535),
        )
      : data,
    width,
    height,
    THREE.RGBAFormat,
    deep ? THREE.HalfFloatType : THREE.UnsignedByteType,
  );
}
