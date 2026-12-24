import * as THREE from "three";

/**
 * Bytes of one depth texel by component type, with or without stencil, as
 * three.js selects the depth format; null for a type it has no format for.
 *
 * @reference three.js 0.187.0, `WebGLTextures.getInternalDepthFormat`
 */
export function readDepthTexelBytes(
  type: THREE.TextureDataType | null,
  stencil: boolean,
): number | null {
  switch (type) {
    case null:
    case THREE.UnsignedIntType:
    case THREE.UnsignedInt248Type:
      return 4;
    case THREE.FloatType:
      return stencil ? 8 : 4;
    case THREE.UnsignedShortType:
      return stencil ? 4 : 2;
    case THREE.UnsignedByteType:
    case THREE.ByteType:
    case THREE.ShortType:
    case THREE.IntType:
    case THREE.HalfFloatType:
    case THREE.UnsignedShort4444Type:
    case THREE.UnsignedShort5551Type:
    case THREE.UnsignedInt5999Type:
    case THREE.UnsignedInt101111Type:
    default:
      return null;
  }
}
