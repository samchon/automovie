import * as THREE from "three";

import type { ITriangleAngle } from "./ITriangleAngle";

/**
 * Prepare the solid angle triangles subtend at one point, reusing its scratch
 * vectors.
 */
export function prepareTriangleAngle(point: THREE.Vector3): ITriangleAngle {
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const cross: THREE.Vector3 = new THREE.Vector3();
  return (pa, pb, pc): number => {
    a.subVectors(pa, point);
    b.subVectors(pb, point);
    c.subVectors(pc, point);
    const la: number = a.length();
    const lb: number = b.length();
    const lc: number = c.length();
    const numerator: number = a.dot(cross.crossVectors(b, c));
    const denominator: number =
      la * lb * lc + a.dot(b) * lc + a.dot(c) * lb + b.dot(c) * la;
    return 2 * Math.atan2(numerator, denominator);
  };
}
