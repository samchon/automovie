import type { IAutoMovieSceneEnvironment } from "@automovie/interface";
import * as THREE from "three";

/**
 * Read how the values of an environment image stand for light.
 *
 * The scene's statement comes first, then the colour space the loader gave the
 * texture. A texture without one is read as sRGB if it holds bytes and as
 * linear otherwise, the convention of image files for a display and of files of
 * measured light.
 *
 * @param texture The loaded image.
 * @param stated The scene's `imageColorSpace`.
 */
export function readEnvironmentColorSpace(
  texture: THREE.Texture,
  stated?: IAutoMovieSceneEnvironment["imageColorSpace"],
): "srgb" | "linear-environment" {
  if (stated !== undefined && stated !== null)
    return stated === "srgb" ? "srgb" : "linear-environment";
  if (texture.colorSpace === THREE.SRGBColorSpace) return "srgb";
  if (texture.colorSpace === THREE.LinearSRGBColorSpace)
    return "linear-environment";
  return texture.type === THREE.UnsignedByteType
    ? "srgb"
    : "linear-environment";
}
