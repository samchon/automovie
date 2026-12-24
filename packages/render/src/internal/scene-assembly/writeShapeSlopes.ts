import * as THREE from "three";

import type { IPreparedShapePart } from "./IPreparedShapePart";
import type { ISkinSlopes } from "./ISkinSlopes";
import { createSkinSlopes } from "./createSkinSlopes";

/**
 * Let the slopes of a part's weights follow its new shape at rest. The first call
 * gives the instance slopes and places of its own, since its siblings share those
 * of the model.
 *
 * @param part The part, whose pieces the instance owns already.
 * @param positions New rest positions in source vertex order.
 * @param known The slopes that the instance owns.
 * @returns The slopes that the instance owns now, or `undefined` for a part whose
 *   weights are the same everywhere.
 */
export function writeShapeSlopes(
  part: IPreparedShapePart,
  positions: ArrayLike<number>,
  known: ISkinSlopes | undefined,
): ISkinSlopes | undefined {
  if (part.slopes === undefined) return undefined;
  const slopes: ISkinSlopes = known ?? createSkinSlopes(part.slopes, positions);
  known?.write(positions);
  for (const { mesh } of part.pieces) {
    const { geometry }: THREE.Mesh = mesh;
    const sources: Int32Array | undefined = geometry.userData
      .automovieSourceVertices as Int32Array | undefined;
    const { count }: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute("position");
    if (known === undefined) {
      geometry.setAttribute(
        "skinHome",
        new THREE.BufferAttribute(new Float32Array(3 * count), 3)
          .setUsage(THREE.DynamicDrawUsage),
      );
      geometry.userData.automovieSkinSlopes = slopes;
      geometry.addEventListener("dispose", slopes.dispose);
    }
    const home: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      geometry.getAttribute("skinHome");
    for (let local: number = 0; local < count; ++local) {
      const from: number = 3 * (sources?.[local] ?? local);
      home.setXYZ(
        local,
        positions[from]!,
        positions[from + 1]!,
        positions[from + 2]!,
      );
    }
    home.needsUpdate = true;
  }
  return slopes;
}
