import * as THREE from "three";

import { SIZED_FORMAT_BYTES } from "../material-textures/SIZED_FORMAT_BYTES";
import type { IGraphicsFormats } from "./IGraphicsFormats";
import { LINEAR_FORMAT_CODES } from "./LINEAR_FORMAT_CODES";

/** Components of the formats that take their size from the component type. */
const UNSIZED_COMPONENTS: Readonly<Record<string, number>> = {
  ALPHA: 1,
  LUMINANCE: 1,
  LUMINANCE_ALPHA: 2,
  RED: 1,
  RG: 2,
  RGB: 3,
  RGBA: 4,
};

/**
 * Read the formats of one context: the sized ones by their table, the unsized
 * ones of whole bytes by their components, the compressed ones by whole blocks.
 */
export function readGraphicsFormats(
  gl: WebGL2RenderingContext,
): IGraphicsFormats {
  const codes: Record<string, unknown> = gl as unknown as Record<string, unknown>;
  const names: Map<number, string> = new Map();
  const texels: Map<number, number> = new Map();
  for (const [name, bytes] of Object.entries(SIZED_FORMAT_BYTES)) {
    names.set(codes[name] as number, name);
    texels.set(codes[name] as number, bytes);
  }
  const components: Map<number, number> = new Map();
  for (const [name, count] of Object.entries(UNSIZED_COMPONENTS)) {
    names.set(codes[name] as number, name);
    components.set(codes[name] as number, count);
  }
  return {
    bytes: (format, type, width, height): number | null => {
      const texel: number | undefined =
        texels.get(format) ??
        (type === gl.UNSIGNED_BYTE ? components.get(format) : undefined);
      if (texel !== undefined) return texel * width * height;
      if (names.has(format)) return null;
      try {
        // three.js names a compressed format by the number WebGL gives it.
        return THREE.TextureUtils.getByteLength(
          width,
          height,
          (LINEAR_FORMAT_CODES.get(format) ?? format) as THREE.CompressedPixelFormat,
          THREE.UnsignedByteType,
        );
      } catch {
        // It throws for a format without a size; nothing asks beforehand.
        return null;
      }
    },
    name: (format): string => names.get(format) ?? `0x${format.toString(16)}`,
  };
}
