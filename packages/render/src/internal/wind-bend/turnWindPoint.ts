import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { IWindBend } from "./IWindBend";

/**
 * Evaluate the GPU wind-bend vertex turn on the CPU in binary64 precision,
 * matching `writeWindBendPars` and `WIND_BEND_POSITION`.
 *
 * @param place Placement matrix (model matrix times instance matrix).
 * @param base Anchor position of the vertex's piece, geometry units.
 * @param tip Tip position of the vertex's piece, geometry units.
 * @param point Vertex at rest, geometry units.
 * @returns Turned vertex in geometry units and turn angle in degrees.
 */
export function turnWindPoint(
  { uniforms }: IWindBend,
  place: THREE.Matrix4,
  base: THREE.Vector3,
  tip: THREE.Vector3,
  point: THREE.Vector3,
): { point: THREE.Vector3; angle: number } {
  const b: THREE.Vector3 = base.clone().applyMatrix4(place);
  const d: THREE.Vector3 = tip.clone().applyMatrix4(place).sub(b).normalize();
  const middle: THREE.Vector3 = b
    .clone()
    .addScaledVector(d, 0.5 * uniforms.automovieBendLength.value);
  const shear: THREE.Vector2 = uniforms.automovieBendShear.value;
  const scale: number =
    shear.y === 0
      ? 1
      : AutoMovieGeometryMath.pow(Math.max(middle.y, 0) / shear.x, shear.y);
  const mean: THREE.Vector3 = uniforms.automovieBendMean.value;
  const across: THREE.Vector3 = mean
    .clone()
    .addScaledVector(d, -d.dot(mean))
    .multiplyScalar(scale);
  const load: number = across.lengthSq();
  if (load === 0) return { point: point.clone(), angle: 0 };
  const along: number = uniforms.automovieBendDirection.value.dot(middle);
  let factor: number = 1;
  for (const gust of uniforms.automovieBendGusts.value)
    factor += gust.x * AutoMovieGeometryMath.cos(gust.z + gust.y * along);
  const angle: number = AutoMovieGeometryMath.atan2(
    uniforms.automovieBendSlope.value * load * factor,
    1,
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
