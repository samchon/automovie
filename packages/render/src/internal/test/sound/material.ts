import type { IAutoMovieMaterial } from "@automovie/interface";

/**
 * One authored gray, rough, nonmetallic material and its optional base-color
 * path.
 */
export function material(id: string, texture?: string): IAutoMovieMaterial {
  return {
    id,
    name: null,
    baseColor: { r: 0.5, g: 0.5, b: 0.5, a: 1, hex: null },
    metallic: 0,
    roughness: 1,
    emissive: null,
    opacity: 1,
    baseColorTexture: texture ?? null,
  };
}
