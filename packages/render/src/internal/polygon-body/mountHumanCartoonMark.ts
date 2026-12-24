import type * as THREE from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import { readBufferAttribute } from "../scene-assembly/readBufferAttribute";

/**
 * Bake one cartoon mark onto the actual polygon front.
 */
export function mountHumanCartoonMark(
  part: THREE.Mesh,
  head: Pick<
    AutoMovieRenderHumanPolygon.IDrawing["head"],
    "min" | "max" | "frontAt"
  >,
): void {
  const minY: number = head.min[1];
  const maxY: number = head.max[1];
  const maxZ: number = head.max[2];
  const centreX: number = (head.min[0] + head.max[0]) / 2;
  const frontAt: (x: number, y: number) => number | undefined = head.frontAt;
  part.updateMatrix();
  part.geometry.applyMatrix4(part.matrix);
  const positions: THREE.BufferAttribute = readBufferAttribute(
    part.geometry,
    "position",
  );
  const array: THREE.TypedArray = positions.array;
  const count: number = positions.count;
  for (let i: number = 0, o: number = 0; i < count; i++, o += 3) {
    const rawY: number = array[o + 1]!;
    const y: number = rawY < minY ? minY : rawY > maxY ? maxY : rawY;
    const requestedX: number = array[o]!;
    let x: number = requestedX;
    let z: number | undefined = frontAt(x, y);
    if (z === undefined) {
      z = frontAt(centreX, y);
      if (z === undefined)
        throw new Error(
          "Polygon front has no centre support for a cartoon mark",
        );
      x = centreX;
      let inside: number = 0;
      let outside: number = 1;
      // Resolve the projected silhouette to one part in 2^16 of mark width.
      for (let step: number = 0; step < 16; step++) {
        const fraction: number = (inside + outside) / 2;
        const candidateX: number =
          centreX + (requestedX - centreX) * fraction;
        const candidateZ: number | undefined = frontAt(candidateX, y);
        if (candidateZ === undefined) outside = fraction;
        else {
          inside = fraction;
          x = candidateX;
          z = candidateZ;
        }
      }
    }
    array[o] = x;
    array[o + 1] = y;
    array[o + 2] = z + array[o + 2]! - maxZ;
  }
  positions.needsUpdate = true;
  part.geometry.computeVertexNormals();
  part.geometry.computeBoundingBox();
  part.geometry.computeBoundingSphere();
  part.position.set(0, 0, 0);
  part.quaternion.identity();
  part.scale.set(1, 1, 1);
  part.updateMatrix();
}
