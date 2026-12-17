import * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import { SKIN_ENVELOPE_MINIMUM_ALIGNMENT } from "./SKIN_ENVELOPE_MINIMUM_ALIGNMENT";
import { SKIN_GPU_RELATIVE_ERROR } from "./SKIN_GPU_RELATIVE_ERROR";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { SKIN_STRETCH_STRIDE } from "./SKIN_STRETCH_STRIDE";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";

/**
 * Write the pose's joint-only sphere from the weighted joints' images of the
 * rest sphere's centre, or return false when no useful bound follows.
 *
 * A dual blend whose least pairwise rotation alignment |q_k . q_l|, the
 * diagonal included, is at or below {@link SKIN_ENVELOPE_MINIMUM_ALIGNMENT} is refused
 * before the anchor is solved, as is a skin without weighted joints. The rest
 * sphere is recomputed only when the position attribute or its version
 * changed. The anchor is the joint image whose farthest other image is
 * nearest, the lowest slot on a tie; the radius is the rest radius, grown by
 * the joints' scale or stretch, plus that spread over the alignment, padded
 * for GPU float32 rounding.
 */
export function computeSkinPoseEnvelope(
  pose: ISkinPose,
  used: Int32Array,
  position: SkinPoseAttribute,
  version: number,
  morphMargin: number = 0,
): boolean {
  if (used.length === 0) return false;
  const t: Float64Array = pose.palette;
  let least: number = 1;
  if (pose.paletteMethod === "dual-quaternion") {
    // Each run of q or -q has identical absolute dots with every rotation.
    // Keep one representative for alignment only. The translated centres
    // still need all slots, even when the entire skin has one rotation.
    if (_rotations.length < used.length)
      _rotations = new Uint32Array(used.length);
    let count: number = 0;
    let px: number = 0;
    let py: number = 0;
    let pz: number = 0;
    let pw: number = 0;
    for (let i: number = 0; i < used.length; ++i) {
      const a: number = used[i]! * SKIN_JOINT_STRIDE + 16;
      const x: number = t[a]!;
      const y: number = t[a + 1]!;
      const z: number = t[a + 2]!;
      const w: number = t[a + 3]!;
      if (count !== 0 && (
        (x === px && y === py && z === pz && w === pw) ||
        (x === -px && y === -py && z === -pz && w === -pw)
      )) continue;
      px = x;
      py = y;
      pz = z;
      pw = w;
      // Include the diagonal to retain the bound for rounded rotations.
      _rotations[count++] = a;
      for (let j: number = 0; j < count; ++j) {
        const b: number = _rotations[j]!;
        const dot: number = Math.abs(
          x * t[b]! + y * t[b + 1]! + z * t[b + 2]! + w * t[b + 3]!,
        );
        if (dot < least) {
          if (dot <= SKIN_ENVELOPE_MINIMUM_ALIGNMENT) return false;
          least = dot;
        }
      }
    }
  }
  if (
    pose.restPosition?.attribute !== position ||
    pose.restPosition.version !== version
  ) {
    const packed: THREE.TypedArray | null = readPackedSkinAttribute(
      position,
      3,
    );
    const count: number = position.count;
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    if (packed !== null) {
      for (let v: number = 0; v < count; ++v) {
        const o: number = 3 * v;
        const x: number = packed[o]!;
        const y: number = packed[o + 1]!;
        const z: number = packed[o + 2]!;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const rcx: number = 0.5 * (minX + maxX);
      const rcy: number = 0.5 * (minY + maxY);
      const rcz: number = 0.5 * (minZ + maxZ);
      pose.rest.center.set(rcx, rcy, rcz);
      let farthest: number = 0;
      for (let v: number = 0; v < count; ++v) {
        const o: number = 3 * v;
        const dx: number = packed[o]! - rcx;
        const dy: number = packed[o + 1]! - rcy;
        const dz: number = packed[o + 2]! - rcz;
        const sq: number = dx * dx + dy * dy + dz * dz;
        if (sq > farthest) farthest = sq;
      }
      pose.rest.radius = Math.sqrt(farthest);
    } else {
      _box.makeEmpty();
      for (let v: number = 0; v < count; ++v)
        _box.expandByPoint(_point.fromBufferAttribute(position, v));
      _box.getCenter(pose.rest.center);
      let farthest: number = 0;
      for (let v: number = 0; v < count; ++v)
        farthest = Math.max(
          farthest,
          pose.rest.center.distanceToSquared(
            _point.fromBufferAttribute(position, v),
          ),
        );
      pose.rest.radius = Math.sqrt(farthest);
    }
    pose.restPosition = { attribute: position, version };
  }
  // Each weighted joint's image of the rest centre; the anchor is the one
  // whose farthest other image is nearest, lowest slot on a tie. Reuse flat
  // scratch arrays to keep per-frame culling bounds allocation-free.
  const usedCount: number = used.length;
  if (_reaches.length < usedCount) {
    _imageX = new Float64Array(usedCount);
    _imageY = new Float64Array(usedCount);
    _imageZ = new Float64Array(usedCount);
    _reaches = new Float64Array(usedCount);
  }
  const cx: number = pose.rest.center.x;
  const cy: number = pose.rest.center.y;
  const cz: number = pose.rest.center.z;
  for (let i: number = 0; i < usedCount; ++i) {
    const o: number = used[i]! * SKIN_JOINT_STRIDE;
    const invW: number =
      1 / (t[o + 3]! * cx + t[o + 7]! * cy + t[o + 11]! * cz + t[o + 15]!);
    _imageX[i] =
      (t[o]! * cx + t[o + 4]! * cy + t[o + 8]! * cz + t[o + 12]!) * invW;
    _imageY[i] =
      (t[o + 1]! * cx + t[o + 5]! * cy + t[o + 9]! * cz + t[o + 13]!) * invW;
    _imageZ[i] =
      (t[o + 2]! * cx + t[o + 6]! * cy + t[o + 10]! * cz + t[o + 14]!) * invW;
    _reaches[i] = 0;
  }
  for (let i: number = 0; i < usedCount; ++i) {
    const ix: number = _imageX[i]!;
    const iy: number = _imageY[i]!;
    const iz: number = _imageZ[i]!;
    for (let j: number = i + 1; j < usedCount; ++j) {
      const dx: number = ix - _imageX[j]!;
      const dy: number = iy - _imageY[j]!;
      const dz: number = iz - _imageZ[j]!;
      const distance: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (distance > _reaches[i]!) _reaches[i] = distance;
      if (distance > _reaches[j]!) _reaches[j] = distance;
    }
  }
  let anchor: number = 0;
  let spread: number = Infinity;
  for (let k: number = 0; k < usedCount; ++k) {
    const reach: number = _reaches[k]!;
    if (reach < spread) {
      spread = reach;
      anchor = k;
    }
  }
  pose.envelope.center.set(
    _imageX[anchor]!,
    _imageY[anchor]!,
    _imageZ[anchor]!,
  );
  const radius: number = reachOf(pose, used, morphMargin) + spread / least;
  pose.envelope.radius =
    radius + (pose.envelope.center.length() + radius) * SKIN_GPU_RELATIVE_ERROR;
  pose.envelopeMorphMargin = morphMargin;
  return true;
}

/**
 * How far a rest point within the rest sphere lands from its joint's image of
 * the rest centre before the spread between joints.
 *
 * A rigid joint keeps the rest radius `r`. A linear joint's matrix `A` may
 * scale (a helper's stretch bone): its spectral norm, the square root of the
 * largest eigenvalue of `A^T A`, is at most `sqrt(1 + |A^T A - I|_F)` by
 * Weyl's inequality. A dual blend first moves a point to the weighted mean of
 * its stretched images `S_k p`, which lies within `r (1 + |S_k - I|_F) + |S_k c
 * - c|` of the centre `c` for the worst weighted `S_k`, and then blends
 * rigidly.
 */
function reachOf(
  pose: ISkinPose,
  used: Int32Array,
  morphMargin: number,
): number {
  const r: number = pose.rest.radius + morphMargin;
  const c: THREE.Vector3 = pose.rest.center;
  if (pose.paletteMethod === "dual-quaternion") {
    const s: Float64Array | null = pose.stretch;
    if (s === null) return r;
    let grow: number = 0;
    let shift: number = 0;
    for (const slot of used) {
      const o: number = slot * SKIN_STRETCH_STRIDE;
      let frobenius: number = 0;
      for (let row: number = 0; row < 3; ++row)
        for (let column: number = 0; column < 3; ++column) {
          const departure: number =
            s[o + row * 4 + column]! - (row === column ? 1 : 0);
          frobenius += departure * departure;
        }
      grow = Math.max(grow, Math.sqrt(frobenius));
      shift = Math.max(
        shift,
        Math.hypot(
          s[o]! * c.x + s[o + 1]! * c.y + s[o + 2]! * c.z + s[o + 3]! - c.x,
          s[o + 4]! * c.x + s[o + 5]! * c.y + s[o + 6]! * c.z + s[o + 7]! - c.y,
          s[o + 8]! * c.x + s[o + 9]! * c.y + s[o + 10]! * c.z + s[o + 11]! - c.z,
        ),
      );
    }
    return r * (1 + grow) + shift;
  }
  const t: Float64Array = pose.palette;
  let norm: number = 1;
  for (const slot of used) {
    const o: number = slot * SKIN_JOINT_STRIDE;
    let frobenius: number = 0;
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j) {
        // (A^T A)_ij: column i of A dotted with column j.
        const gram: number =
          t[o + i * 4]! * t[o + j * 4]! +
          t[o + i * 4 + 1]! * t[o + j * 4 + 1]! +
          t[o + i * 4 + 2]! * t[o + j * 4 + 2]!;
        const departure: number = gram - (i === j ? 1 : 0);
        frobenius += departure * departure;
      }
    norm = Math.max(norm, Math.sqrt(1 + Math.sqrt(frobenius)));
  }
  return r * norm;
}

let _rotations: Uint32Array = new Uint32Array(0);
let _imageX: Float64Array = new Float64Array(0);
let _imageY: Float64Array = new Float64Array(0);
let _imageZ: Float64Array = new Float64Array(0);
let _reaches: Float64Array = new Float64Array(0);

const _point: THREE.Vector3 = new THREE.Vector3();

const _box: THREE.Box3 = new THREE.Box3();
