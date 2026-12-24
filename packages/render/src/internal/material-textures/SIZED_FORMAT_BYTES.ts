import type * as THREE from "three";

/**
 * Bytes of one texel in each sized internal format of WebGL2. The 24 depth bits
 * stand in a 32-bit word, and a float depth with stencil in two of them.
 *
 * @reference Khronos Group, "OpenGL ES 3.0.6", tables of the sized internal
 *   colour, depth and stencil formats
 */
export const SIZED_FORMAT_BYTES: Readonly<
  Record<
    Exclude<
      THREE.PixelFormatGPU,
      "ALPHA" | "RGB" | "RGBA" | "LUMINANCE" | "LUMINANCE_ALPHA" | "RED_INTEGER"
    >,
    number
  >
> = {
  R8: 1,
  R8_SNORM: 1,
  R8I: 1,
  R8UI: 1,
  R16I: 2,
  R16UI: 2,
  R16F: 2,
  RG8: 2,
  RG8_SNORM: 2,
  RG8I: 2,
  RG8UI: 2,
  RGB565: 2,
  RGBA4: 2,
  RGB5_A1: 2,
  DEPTH_COMPONENT16: 2,
  RGB8: 3,
  RGB8_SNORM: 3,
  RGB8I: 3,
  RGB8UI: 3,
  SRGB8: 3,
  R32I: 4,
  R32UI: 4,
  R32F: 4,
  RG16I: 4,
  RG16UI: 4,
  RG16F: 4,
  RGB9_E5: 4,
  R11F_G11F_B10F: 4,
  RGB10_A2: 4,
  RGB10_A2UI: 4,
  RGBA8: 4,
  RGBA8_SNORM: 4,
  RGBA8I: 4,
  RGBA8UI: 4,
  SRGB8_ALPHA8: 4,
  DEPTH_COMPONENT24: 4,
  DEPTH_COMPONENT32F: 4,
  DEPTH24_STENCIL8: 4,
  RGB16I: 6,
  RGB16UI: 6,
  RGB16F: 6,
  RG32I: 8,
  RG32UI: 8,
  RG32F: 8,
  RGBA16I: 8,
  RGBA16UI: 8,
  RGBA16F: 8,
  DEPTH32F_STENCIL8: 8,
  RGB32I: 12,
  RGB32UI: 12,
  RGB32F: 12,
  RGBA32I: 16,
  RGBA32UI: 16,
  RGBA32F: 16,
};
