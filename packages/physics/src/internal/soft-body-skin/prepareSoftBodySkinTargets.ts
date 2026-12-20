import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySkeletonBonesOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISoftBodySkinBlendWeight } from "./ISoftBodySkinBlendWeight";
import type { ISoftBodySkinBoundParticle } from "./ISoftBodySkinBoundParticle";
import type { ISoftBodySkinFace } from "./ISoftBodySkinFace";
import type { ISoftBodySkinParticleSlots } from "./ISoftBodySkinParticleSlots";
import type { ISoftBodySkinTargets } from "./ISoftBodySkinTargets";
import type { ISoftBodySkinWeightSlot } from "./ISoftBodySkinWeightSlot";
import { prepareDemandedSoftBodySkinFaces } from "./prepareDemandedSoftBodySkinFaces";

const rotateVectorQuaternion = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

/**
 * Prepare a skin's positions: every skinned particle skinned to one step's
 * bones, with a surface normal where a back stop needs one.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties::SkinVertices`.
 * The skinned position is the linear blend sum_j w_j (q_j o_j + t_j) of the
 * bind offsets `softBodySkinOffsets` gives, with the step's bone frames (t_j,
 * q_j). The normal is the normalized sum of the unit normals of the lattice
 * triangles around the particle whose three particles are all skinned,
 * evaluated at their skinned positions, or zero when none is or the sum
 * vanishes. Collect the face incidences during preparation, as in Jolt's
 * `CalculateSkinnedConstraintNormals`. Evaluate each face once per step and
 * accumulate its unit normal in row-major cell order, the cell's
 * `(c, r), (c + 1, r), (c + 1, r + 1)` triangle before its
 * `(c, r), (c + 1, r + 1), (c, r + 1)` one, both wound so that their normal is
 * the column direction crossed with the row direction. `slot` maps each
 * particle to its skin index, or -1 for an unskinned particle.
 */
export function prepareSoftBodySkinTargets(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
  normalSlots: readonly number[],
): (
  offsets: readonly number[],
) => (bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets {
  const faces: readonly ISoftBodySkinFace[] | undefined =
    normalSlots.length === 0
      ? undefined
      : prepareDemandedSoftBodySkinFaces(columns, rows, skin, slot, normalSlots);
  let weightAt: number = 0;
  const particles: ISoftBodySkinParticleSlots[] = skin.particles.map(
    (
      entry: IAutoMovieSoftSkin.IParticle,
      index: number,
    ): ISoftBodySkinParticleSlots => {
      const weights: ISoftBodySkinWeightSlot[] = entry.weights.map(
        (weight: IAutoMovieSoftSkin.IWeight): ISoftBodySkinWeightSlot => {
        const at: number = weightAt * 3;
        ++weightAt;
        return {
          at,
          bone: BONE_INDEX[weight.bone],
          weight: weight.weight,
        };
      });
      return { at: index * 3, weights };
    },
  );
  return (
    offsets: readonly number[],
  ): ((
    bones: IAutoMovieResolvedBones,
  ) => ISoftBodySkinTargets) => {
    const bound: ISoftBodySkinBoundParticle[] = particles.map(
      (
        { at, weights }: ISoftBodySkinParticleSlots,
      ): ISoftBodySkinBoundParticle => ({
      at,
      blend: weights.map(
        (
          { at, bone, weight }: ISoftBodySkinWeightSlot,
        ): ISoftBodySkinBlendWeight => ({
          bone,
          weight,
          offset: {
            x: offsets[at]!,
            y: offsets[at + 1]!,
            z: offsets[at + 2]!,
          },
        }),
      ),
    }));
    const components: number = bound.length * 3;
    return (
      bones: IAutoMovieResolvedBones,
    ): ISoftBodySkinTargets => {
      const target: Float64Array<ArrayBuffer> = new Float64Array(components);
      for (const { at, blend } of bound) {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (const weight of blend) {
          const bone: IAutoMovieResolvedBone = bones[weight.bone]!;
          const moved: IAutoMovieVector3 =
            rotateVectorQuaternion(bone.worldRotation, weight.offset);
          x += weight.weight * (moved.x + bone.worldPosition.x);
          y += weight.weight * (moved.y + bone.worldPosition.y);
          z += weight.weight * (moved.z + bone.worldPosition.z);
        }
        target[at] = x;
        target[at + 1] = y;
        target[at + 2] = z;
      }

      if (faces === undefined) return { target, normal: undefined };
      const normal: Float64Array<ArrayBuffer> = new Float64Array(components);
      for (const { corners: [sa, sb, sd], normalPlaces } of faces) {
        const ux: number = target[sb] - target[sa];
        const uy: number = target[sb + 1] - target[sa + 1];
        const uz: number = target[sb + 2] - target[sa + 2];
        const vx: number = target[sd] - target[sa];
        const vy: number = target[sd + 1] - target[sa + 1];
        const vz: number = target[sd + 2] - target[sa + 2];
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (length === 0) continue;
        const x: number = nx / length;
        const y: number = ny / length;
        const z: number = nz / length;
        for (const at of normalPlaces) {
          normal[at] += x;
          normal[at + 1] += y;
          normal[at + 2] += z;
        }
      }
      for (const index of normalSlots) {
        const at: number = index * 3;
        const x: number = normal[at];
        const y: number = normal[at + 1];
        const z: number = normal[at + 2];
        const length: number = Math.sqrt(x * x + y * y + z * z);
        normal[at] = length === 0 ? 0 : x / length;
        normal[at + 1] = length === 0 ? 0 : y / length;
        normal[at + 2] = length === 0 ? 0 : z / length;
      }
      return { target, normal };
    };
  };
}
