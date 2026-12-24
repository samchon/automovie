import * as THREE from "three";

import type { ILeafFlutter } from "./ILeafFlutter";

/**
 * The program's own turn of one vertex, on the CPU: `LEAF_FLUTTER_PARS` and
 * `LEAF_FLUTTER_POSITION` line by line, in double precision.
 *
 * @param place The placement, model matrix times instance matrix.
 * @param base The vertex's leaf base, geometry units.
 * @param tip The vertex's leaf tip, geometry units.
 * @param point The vertex at rest, geometry units.
 * @returns The vertex turned, geometry units, and the leaf's turn, degrees.
 */
export function turnLeafPoint(
  { uniforms }: ILeafFlutter,
  place: THREE.Matrix4,
  base: THREE.Vector3,
  tip: THREE.Vector3,
  point: THREE.Vector3,
): { point: THREE.Vector3; angle: number } {
  const b: THREE.Vector3 = base.clone().applyMatrix4(place);
  const d: THREE.Vector3 = tip.clone().applyMatrix4(place).sub(b).normalize();
  const middle: THREE.Vector3 = b
    .clone()
    .addScaledVector(d, 0.5 * uniforms.automovieLeafLength.value);
  const shear: THREE.Vector2 = uniforms.automovieLeafShear.value;
  const scale: number =
    shear.y === 0 ? 1 : (Math.max(middle.y, 0) / shear.x) ** shear.y;
  const mean: THREE.Vector3 = uniforms.automovieLeafMean.value;
  const across: THREE.Vector3 = mean
    .clone()
    .addScaledVector(d, -d.dot(mean))
    .multiplyScalar(scale);
  const load: number = across.lengthSq();
  if (load === 0) return { point: point.clone(), angle: 0 };
  const along: number = uniforms.automovieLeafDirection.value.dot(middle);
  let factor: number = 1;
  for (const gust of uniforms.automovieLeafGusts.value)
    factor += gust.x * Math.cos(gust.z + gust.y * along);
  const angle: number = Math.atan(
    uniforms.automovieLeafSlope.value * load * factor,
  );
  const axis: THREE.Vector3 = d.clone().cross(across).normalize();
  const world: THREE.Vector3 = point.clone().applyMatrix4(place).sub(b);
  const turned: THREE.Vector3 = world.clone().applyAxisAngle(axis, angle).sub(
    world,
  );
  const linear: THREE.Matrix3 = new THREE.Matrix3().setFromMatrix4(place).invert();
  return {
    point: point.clone().add(turned.applyMatrix3(linear)),
    angle: (angle * 180) / Math.PI,
  };
}
