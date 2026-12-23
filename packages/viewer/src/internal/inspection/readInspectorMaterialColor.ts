import type { IAutoMovieRenderInspectionPath } from "@automovie/render";
import * as THREE from "three";

import { readInspectorTextureMean } from "./readInspectorTextureMean";

/**
 * The colour an object's surface has before light: the material's colour times
 * the means of its texture, its vertex colours and its instance colours, all in
 * linear light.
 *
 * A texture that cannot be read is left out and said to be there. A material
 * without a base colour, such as one with its own shader, gives null.
 */
export function readInspectorMaterialColor(
  object: IAutoMovieRenderInspectionPath["object"],
  material: THREE.Material,
): IReadInspectorMaterialColorResult | null {
  const { color, map }: IColored = material as THREE.Material & IColored;
  if (!(color instanceof THREE.Color)) return null;
  const value: THREE.Color = color.clone();
  let textured: boolean = false;
  if (map instanceof THREE.Texture) {
    // What a cutout or a blend leaves transparent has no part in the colour.
    const mean: THREE.Color | null = readInspectorTextureMean(
      map,
      material.transparent || material.alphaTest > 0,
    );
    if (mean === null) textured = true;
    else value.multiply(mean);
  }
  if (material.vertexColors)
    multiply(value, object.geometry.getAttribute("color"));
  if (object instanceof THREE.InstancedMesh)
    multiply(value, object.instanceColor, object.count);
  return { color: value.getHex(THREE.SRGBColorSpace), textured };
}

/** Multiply by the mean of the first colours of an attribute, if there are any. */
function multiply(
  value: THREE.Color,
  colors: IColors | null | undefined,
  count: number = colors?.count ?? 0,
): void {
  if (colors === null || colors === undefined || count === 0) return;
  const mean: THREE.Color = new THREE.Color(0, 0, 0);
  for (let index: number = 0; index < count; index++) {
    mean.r += colors.getX(index);
    mean.g += colors.getY(index);
    mean.b += colors.getZ(index);
  }
  value.multiply(mean.multiplyScalar(1 / count));
}

type IColors = Pick<
  THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
  "count" | "getX" | "getY" | "getZ"
>;

/** The base colour and texture that a material may have. */
interface IColored {
  readonly color?: unknown;
  readonly map?: unknown;
}

interface IReadInspectorMaterialColorResult {
  /** sRGB hex colour. */
  readonly color: number;

  /** Whether a texture that could not be read changes the colour. */
  readonly textured: boolean;
}
