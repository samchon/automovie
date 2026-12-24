import * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { readSparseMorphLayout } from "../scene-assembly/readSparseMorphLayout";
import { EMPTY_SKIN_MORPH_INFLUENCES } from "./EMPTY_SKIN_MORPH_INFLUENCES";
import { EMPTY_SKIN_MORPH_TARGETS } from "./EMPTY_SKIN_MORPH_TARGETS";
import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import type { ISkinPoseMorph } from "./ISkinPoseMorph";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";
import { blendSkinVertex } from "./blendSkinVertex";
import { isNonzeroInfluence } from "./isNonzeroInfluence";
import { prepareSkinPoseSkin } from "./prepareSkinPoseSkin";
import { readPackedSkinAttribute } from "./readPackedSkinAttribute";
import { readSkinAttributeVersion } from "./readSkinAttributeVersion";
import { refreshSkinPosePalette } from "./refreshSkinPosePalette";
import { sameSkinPoseMorphs } from "./sameSkinPoseMorphs";
import { sameSparseMorphWeights } from "./sameSparseMorphWeights";
import { skinGpuRelativeError } from "./skinGpuRelativeError";

/**
 * Bring the pose's vertices to the current key: the skin, the joint table, the
 * position attribute and the live morphs. Bulk queries can pass
 * `checkMatrices` to compare the live matrices explicitly; repeated point
 * queries follow the writer's revision.
 *
 * Each vertex is morphed, through three's own query for its dense morph
 * targets, then blended linearly or as a dual quaternion over all its
 * influences. The posed box, the radius about its centre and the GPU
 * rounding padding at the largest coordinate follow from the cache.
 */
export function evaluateSkinPose(
  pose: ISkinPose,
  checkMatrices: boolean = false,
): void {
  const mesh: ISkinPoseMesh = pose.mesh;
  const geometry: THREE.BufferGeometry = mesh.geometry;
  const skin: ISkinPoseSkin = prepareSkinPoseSkin(pose);
  if (
    checkMatrices ||
    pose.palettePending ||
    pose.paletteMethod !== mesh.method ||
    pose.paletteSkeleton !== mesh.skeleton
  )
    refreshSkinPosePalette(pose, skin.used);

  const position: SkinPoseAttribute = geometry.attributes.position!;
  const version: number = readSkinAttributeVersion(position);
  const sparseLayout: ISparseMorphLayout | undefined =
    readSparseMorphLayout(geometry);
  const targets: SkinPoseAttribute[] =
    geometry.morphAttributes.position ?? EMPTY_SKIN_MORPH_TARGETS;
  const influences: number[] =
    mesh.morphTargetInfluences ?? EMPTY_SKIN_MORPH_INFLUENCES;
  const hasInfluence: boolean = influences.some(isNonzeroInfluence);
  const sparseMorphing: boolean = sparseLayout !== undefined && hasInfluence;
  const stockMorphing: boolean =
    !sparseMorphing && targets.length !== 0 && hasInfluence;
  const relative: boolean = geometry.morphTargetsRelative;
  if (
    pose.posePosition?.attribute === position &&
    pose.posePosition.version === version &&
    (sparseMorphing
      ? pose.poseSparseMorphLayout === sparseLayout &&
        pose.poseSparseMorphVersion === sparseLayout.version &&
        sameSparseMorphWeights(
          pose.poseSparseMorphWeights,
          sparseLayout.targetCount,
          influences,
        ) &&
        pose.poseMorphs.length === 0
      : pose.poseSparseMorphLayout === null &&
        (stockMorphing
          ? pose.poseMorphsRelative === relative &&
            sameSkinPoseMorphs(pose.poseMorphs, targets, influences)
          : pose.poseMorphs.length === 0))
  )
    return;

  pose.posePosition = { attribute: position, version };
  if (sparseMorphing) {
    pose.poseSparseMorphLayout = sparseLayout!;
    pose.poseSparseMorphVersion = sparseLayout!.version;
    pose.poseSparseMorphWeights = Array.from(
      { length: sparseLayout!.targetCount },
      (_: unknown, i: number): number => influences[i] ?? 0,
    );
    pose.poseMorphsRelative = true;
    pose.poseMorphs = [];
  } else {
    pose.poseSparseMorphLayout = null;
    pose.poseSparseMorphVersion = -1;
    pose.poseSparseMorphWeights = [];
    pose.poseMorphsRelative = relative;
    pose.poseMorphs = stockMorphing
      ? targets.map((attribute: SkinPoseAttribute, i: number): ISkinPoseMorph => ({
          attribute,
          version: readSkinAttributeVersion(attribute),
          weight: influences[i]!,
        }))
      : [];
  }
  const count: number = position.count;
  const t: Float64Array = pose.palette;

  if (pose.posed.length !== count * 3) pose.posed = new Float32Array(count * 3);
  const posed: Float32Array = pose.posed;
  const { firsts, joints, weights, widest }: ISkinPoseSkin = skin;
  const dual: boolean = mesh.method === "dual-quaternion";
  const stretch: Float64Array | null = pose.stretch;
  const packed: THREE.TypedArray | null = readPackedSkinAttribute(position, 3);
  const deltaFirsts: Uint32Array | null = sparseMorphing
    ? sparseLayout!.posOffsets
    : null;
  const deltas: Float32Array | null = sparseMorphing
    ? sparseLayout!.posEntries
    : null;
  const deltaWeights: Float64Array = Float64Array.from(
    pose.poseSparseMorphWeights,
  );
  const morphed: THREE.Vector3 = pose.envelopeWorkspace.point;
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let v: number = 0; v < count; ++v) {
    const at: number = v * 3;
    let px: number;
    let py: number;
    let pz: number;
    if (stockMorphing) {
      THREE.Mesh.prototype.getVertexPosition.call(mesh, v, morphed);
      px = morphed.x;
      py = morphed.y;
      pz = morphed.z;
    } else if (packed !== null) {
      px = packed[at]!;
      py = packed[at + 1]!;
      pz = packed[at + 2]!;
    } else {
      px = position.getX(v);
      py = position.getY(v);
      pz = position.getZ(v);
    }
    if (deltaFirsts !== null && deltas !== null) {
      let dx: number = 0;
      let dy: number = 0;
      let dz: number = 0;
      for (
        let e: number = 4 *
        deltaFirsts[v]!;
        e < 4 * deltaFirsts[v +
        1]!;
        e += 4
      ) {
        const weight: number = deltaWeights[deltas[e + 3]!]!;
        dx += deltas[e]! * weight;
        dy += deltas[e + 1]! * weight;
        dz += deltas[e + 2]! * weight;
      }
      px += dx;
      py += dy;
      pz += dz;
    }
    blendSkinVertex(
      t,
      joints,
      weights,
      firsts[v]!,
      firsts[v + 1]!,
      dual,
      px,
      py,
      pz,
      true,
      posed,
      at,
      stretch,
    );
    const x: number = posed[at]!;
    const y: number = posed[at + 1]!;
    const z: number = posed[at + 2]!;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  if (count === 0) pose.extent.makeEmpty();
  else {
    pose.extent.min.set(minX, minY, minZ);
    pose.extent.max.set(maxX, maxY, maxZ);
  }

  // Radius about the box centre and the error scale, from the cache.
  const cx: number = (minX + maxX) / 2;
  const cy: number = (minY + maxY) / 2;
  const cz: number = (minZ + maxZ) / 2;
  let farthest: number = 0;
  for (let i: number = 0; i < posed.length; i += 3) {
    const dx: number = posed[i]! - cx;
    const dy: number = posed[i + 1]! - cy;
    const dz: number = posed[i + 2]! - cz;
    const squared: number = dx * dx + dy * dy + dz * dz;
    if (squared > farthest) farthest = squared;
  }
  pose.radius = count === 0 ? 0 : Math.sqrt(farthest);
  pose.padding =
    count === 0
      ? 0
      : Math.max(-minX, maxX, -minY, maxY, -minZ, maxZ, 0) *
        skinGpuRelativeError(widest);
}
