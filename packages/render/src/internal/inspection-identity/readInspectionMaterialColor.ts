import * as THREE from "three";

import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import type { IInspectionMaterialColor } from "./IInspectionMaterialColor";
import { readInspectionTextureMean } from "./readInspectionTextureMean";

/**
 * Surface base colour before light: the material's colour times the means of
 * its base texture, vertex colours and instance colours, all in linear light.
 *
 * Returns `null` when the material declares no base colour.
 */
export function readInspectionMaterialColor(
  object: IAutoMovieRenderInspectionPath["object"],
  material: THREE.Material,
): IInspectionMaterialColor | null {
  const { color, map } = material as THREE.Material & {
    readonly color?: unknown;
    readonly map?: unknown;
  };
  if (!(color instanceof THREE.Color)) return null;
  const value: THREE.Color = color.clone();
  let textured: boolean = false;
  if (map instanceof THREE.Texture) {
    const mean: THREE.Color | null = readInspectionTextureMean(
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

function multiply(
  value: THREE.Color,
  colors:
    | Pick<
        THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
        "count" | "getX" | "getY" | "getZ"
      >
    | null
    | undefined,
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
