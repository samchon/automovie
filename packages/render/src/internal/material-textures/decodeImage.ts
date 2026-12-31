import type { IAutoMovieImage } from "@automovie/interface";
import type * as THREE from "three";

import { decodeImageBytes } from "./decodeImageBytes";

/**
 * Decode an image a model carries into an RGBA texture the shot cache owns like
 * a loaded asset, as `decodeImageBytes` reads the file. Bytes that are not read
 * reject with the image id.
 */
export async function decodeImage(
  image: IAutoMovieImage,
): Promise<THREE.DataTexture> {
  const binary: string = atob(image.data);
  const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(binary.length);
  for (let i: number = 0; i < binary.length; ++i)
    bytes[i] = binary.charCodeAt(i);
  try {
    return await decodeImageBytes(image.id, bytes);
  } catch (error) {
    throw new Error(
      `Carried image "${image.id}" is not read: ${error instanceof Error ? error.message : String(error)}.`,
      { cause: error },
    );
  }
}
