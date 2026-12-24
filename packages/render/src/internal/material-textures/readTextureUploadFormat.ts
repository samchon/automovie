import * as THREE from "three";

/**
 * The report's own word for an upload format, where it has one: a stated
 * internal format first, else the pair of format and component type. A format
 * without a word stays unnamed; its bytes are counted all the same
 * (`measureTextureStorage`).
 */
export function readTextureUploadFormat(
  texture: THREE.Texture,
): "r16f" | "rgba8" | "rg16f" | "rgba16f" | "rgba32f" | undefined {
  return texture.internalFormat === "RGBA32F"
    ? "rgba32f"
    : texture.internalFormat === "RGBA16F"
      ? "rgba16f"
      : texture.internalFormat === "R16F"
        ? "r16f"
        : texture.internalFormat === "RG16F"
          ? "rg16f"
          : texture.internalFormat === "RGBA8" ||
              texture.internalFormat === "SRGB8_ALPHA8"
            ? "rgba8"
            : texture.internalFormat !== null
              ? undefined
              : texture.format === THREE.RedFormat &&
                  texture.type === THREE.HalfFloatType
                ? "r16f"
                : texture.format === THREE.RGFormat &&
                    texture.type === THREE.HalfFloatType
                  ? "rg16f"
                  : texture.format !== THREE.RGBAFormat
                    ? undefined
                    : texture.type === THREE.UnsignedByteType
                      ? "rgba8"
                      : texture.type === THREE.HalfFloatType
                        ? "rgba16f"
                        : texture.type === THREE.FloatType
                          ? "rgba32f"
                          : undefined;
}
