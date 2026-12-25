import * as THREE from "three";

import type { ITurnedPatch } from "./ITurnedPatch";

/**
 * The unit normal that a bent skin has at one corner of a single triangle.
 *
 * The skin blends a joint at rest with a moved one as dual quaternions. The share
 * of the moved one runs evenly over the triangle, so the skin also leans where the
 * share changes. Both are read off the moved points themselves, by differences
 * along the two edges at the corner. Square to the triangle the share is constant.
 */
export function turnPatchNormal(
  { corners, shares, motion }: ITurnedPatch,
  corner: number,
  normal: THREE.Vector3,
): THREE.Vector3 {
  const home: THREE.Vector3 = corners[corner]!;
  const share: number = shares[corner]!;
  const others: readonly number[] = [(corner + 1) % 3, (corner + 2) % 3];
  const [one, two] = others.map((other: number): THREE.Vector3 =>
    corners[other]!.clone().sub(home)) as [THREE.Vector3, THREE.Vector3];
  const out: THREE.Vector3 = one.clone().cross(two).normalize();
  const [alongOne, alongTwo] = [one, two].map((edge: THREE.Vector3, k: number): THREE.Vector3 => {
    const change: number = shares[others[k]!]! - share;
    const [ahead, behind] = [STEP, -STEP].map((step: number): THREE.Vector3 =>
      move(motion, share + step * change, home.clone().addScaledVector(edge, step))) as [THREE.Vector3, THREE.Vector3];
    return ahead.sub(behind).divideScalar(2 * STEP);
  }) as [THREE.Vector3, THREE.Vector3];
  const alongOut: THREE.Vector3 = move(motion, share, home.clone().add(out)).sub(move(motion, share, home));
  // The surface turns the edges into their images, and a normal by the inverse transpose of that.
  const surface: THREE.Matrix4 = new THREE.Matrix4()
    .makeBasis(alongOne, alongTwo, alongOut)
    .multiply(new THREE.Matrix4().makeBasis(one, two, out).invert());
  return normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(surface)).normalize();
}

/** Share of an edge between a corner and the points beside it. */
const STEP: number = 1e-4;

/** Move a point by the blend of rest and a motion that has this share of it. */
function move(motion: THREE.Matrix4, share: number, point: THREE.Vector3): THREE.Vector3 {
  const turn: THREE.Quaternion = new THREE.Quaternion().setFromRotationMatrix(motion);
  const { x, y, z }: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(motion);
  const blend: THREE.Quaternion = new THREE.Quaternion(
    share * turn.x,
    share * turn.y,
    share * turn.z,
    1 - share + share * turn.w,
  );
  // The way is twice the dual part times the conjugate of the real one, over its square.
  const way: THREE.Quaternion = new THREE.Quaternion(x / 2, y / 2, z / 2, 0)
    .multiply(turn)
    .multiply(blend.clone().conjugate());
  return point.applyQuaternion(blend.clone().normalize())
    .addScaledVector(new THREE.Vector3(way.x, way.y, way.z), (2 * share) / blend.lengthSq());
}
