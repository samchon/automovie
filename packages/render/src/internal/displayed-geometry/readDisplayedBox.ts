import * as THREE from "three";

import { hasGeometryMorphTargets } from "../scene-assembly/hasGeometryMorphTargets";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { isBufferAttribute } from "../three-kinds/isBufferAttribute";
import { isFloat32Array } from "../three-kinds/isFloat32Array";
import { INSPECTION_BOX_AXES } from "./INSPECTION_BOX_AXES";

/**
 * Prove the twelve drawn triangles form one closed local box.
 */
export function readDisplayedBox(
  geometry: THREE.BufferGeometry,
): THREE.Box3 | null {
  const points = geometry.getAttribute("position");
  const indices: THREE.BufferAttribute | null = geometry.getIndex();
  if (
    !isBufferAttribute(points) ||
    !isFloat32Array(points.array) ||
    points.itemSize !== 3 ||
    points.normalized ||
    indices?.normalized ||
    ![8, 24, 36].includes(points.count) ||
    (indices?.count ?? points.count) !== 36 ||
    geometry.drawRange.start !== 0 ||
    geometry.drawRange.count < 36 ||
    hasGeometryMorphTargets(geometry)
  )
    return null;
  const box: THREE.Box3 = new THREE.Box3().setFromBufferAttribute(points);
  if (
    INSPECTION_BOX_AXES.some(
      (axis) => box.min[axis] >= box.max[axis],
    )
  )
    return null;
  const codes: number[] = [];
  for (let i: number = 0; i < points.count; ++i) {
    const point: number[] = [points.getX(i), points.getY(i), points.getZ(i)];
    let code: number = 0;
    for (const [j, axis] of INSPECTION_BOX_AXES.entries()) {
      if (point[j] === box.max[axis]) code |= 1 << j;
      else if (point[j] !== box.min[axis]) return null;
    }
    codes.push(code);
  }
  const faces: number[][] = Array.from({ length: 6 }, () => []);
  for (let i: number = 0; i < 36; i += 3) {
    const a: number = codes[indices?.getX(i) ?? i] ?? -1;
    const b: number = codes[indices?.getX(i + 1) ?? i + 1] ?? -1;
    const c: number = codes[indices?.getX(i + 2) ?? i + 2] ?? -1;
    if (a < 0 || b < 0 || c < 0 || a === b || a === c || b === c) return null;
    const fixed: number = ~((a ^ b) | (a ^ c)) & 7;
    const axis: number =
      fixed === 1 ? 0 : fixed === 2 ? 1 : fixed === 4 ? 2 : -1;
    if (axis < 0) return null;
    const u: number = (axis + 1) % 3;
    const v: number = (axis + 2) % 3;
    function delta(p: number, j: number): number {
      return ((p >> j) & 1) - ((a >> j) & 1);
    }
    const winding: number =
      delta(b, u) * delta(c, v) - delta(b, v) * delta(c, u);
    const side: number = (a >> axis) & 1;
    if (winding !== side * 2 - 1) return null;
    faces[axis * 2 + side]!.push((1 << a) | (1 << b) | (1 << c));
  }
  for (const [face, triangles] of faces.entries()) {
    if (triangles.length !== 2) return null;
    const common: number = triangles[0]! & triangles[1]!;
    const diagonal: number = 7 ^ (1 << Math.floor(face / 2));
    const start: number = 31 - Math.clz32(common);
    if (common !== ((1 << start) | (1 << (start ^ diagonal)))) return null;
  }
  return box;
}
