import * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";

/**
 * Write the pose's joint-only sphere from the weighted joints' images of the
 * rest sphere's centre, or return false when no useful bound follows.
 *
 * A dual blend whose least pairwise rotation alignment |q_k . q_l|, the
 * diagonal included, is at or below {@link MINIMUM_ALIGNMENT} is refused
 * before the anchor is solved, as is a skin without weighted joints. The rest
 * sphere is recomputed only when the position attribute or its version
 * changed. The anchor is the joint image whose farthest other image is
 * nearest, the lowest slot on a tie; the radius is the rest radius plus that
 * spread over the alignment, padded for GPU float32 rounding.
 */
export function computeSkinPoseEnvelope(
  pose: ISkinPose,
  used: Int32Array,
  position: SkinPoseAttribute,
  version: number,
): boolean {
  if (used.length === 0) return false;
  const t: Float64Array = pose.palette;
  let least: number = 1;
  if (pose.paletteMethod === "dual-quaternion") {
    // Include the diagonal, preserving the same bound for rounded rotations.
    for (let i: number = 0; i < used.length; ++i) {
      const a: number = used[i]! * SKIN_JOINT_STRIDE + 16;
      for (let j: number = i; j < used.length; ++j) {
        const b: number = used[j]! * SKIN_JOINT_STRIDE + 16;
        const dot: number = Math.abs(
          t[a]! * t[b]! +
          t[a + 1]! * t[b + 1]! +
          t[a + 2]! * t[b + 2]! +
          t[a + 3]! * t[b + 3]!,
        );
        if (dot < least) least = dot;
      }
    }
    if (least <= MINIMUM_ALIGNMENT) return false;
  }
  if (
    pose.restPosition?.attribute !== position ||
    pose.restPosition.version !== version
  ) {
    _box.makeEmpty();
    for (let v: number = 0; v < position.count; ++v)
      _box.expandByPoint(_point.fromBufferAttribute(position, v));
    _box.getCenter(pose.rest.center);
    let farthest: number = 0;
    for (let v: number = 0; v < position.count; ++v)
      farthest = Math.max(
        farthest,
        pose.rest.center.distanceToSquared(
          _point.fromBufferAttribute(position, v),
        ),
      );
    pose.rest.radius = Math.sqrt(farthest);
    pose.restPosition = { attribute: position, version };
  }
  // Each weighted joint's image of the rest centre; the anchor is the one
  // whose farthest other image is nearest, lowest slot on a tie.
  const images: THREE.Vector3[] = [];
  for (const slot of used) {
    _matrix.fromArray(t, slot * SKIN_JOINT_STRIDE);
    images.push(pose.rest.center.clone().applyMatrix4(_matrix));
  }
  const reaches: Float64Array = new Float64Array(images.length);
  for (let i: number = 0; i < images.length; ++i) {
    const image: THREE.Vector3 = images[i]!;
    for (let j: number = i + 1; j < images.length; ++j) {
      const distance: number = image.distanceTo(images[j]!);
      reaches[i] = Math.max(reaches[i]!, distance);
      reaches[j] = Math.max(reaches[j]!, distance);
    }
  }
  let anchor: number = 0;
  let spread: number = Infinity;
  for (const [k, reach] of reaches.entries()) {
    if (reach < spread) {
      spread = reach;
      anchor = k;
    }
  }
  pose.envelope.center.copy(images[anchor]!);
  const radius: number = pose.rest.radius + spread / least;
  pose.envelope.radius =
    radius + (pose.envelope.center.length() + radius) * SKIN_GPU_RELATIVE_ERROR;
  return true;
}

/**
 * Least pairwise |q_k . q_l| the joint-only sphere accepts; below it the bound
 * is too loose and the vertices decide.
 */
const MINIMUM_ALIGNMENT: number = 0.25;

const _matrix: THREE.Matrix4 = new THREE.Matrix4();

const _point: THREE.Vector3 = new THREE.Vector3();

const _box: THREE.Box3 = new THREE.Box3();
