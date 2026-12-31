import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import type { ISkinCertainty } from "./ISkinCertainty";
import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";
import type { ISkinPoseMorph } from "./ISkinPoseMorph";
import type { ISkinPosePosition } from "./ISkinPosePosition";
import type { ISkinPoseReach } from "./ISkinPoseReach";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import type { SkinPoseAttribute } from "./SkinPoseAttribute";

/**
 * The CPU pose of one skinned mesh: posed positions under a complete
 * dependency key, the exact extent, and the joint-only safe sphere, with the
 * keys and joint table they were computed from.
 *
 * `PosedSkinnedMesh` owns one and documents the operator order, the
 * key and the sphere's derivation. {@link createSkinPose} opens one,
 * {@link evaluateSkinPose} brings its vertices to the current key,
 * {@link encloseSkinPose} writes the joint-only sphere and
 * {@link resetSkinPose} forgets it.
 */
export interface ISkinPose {
  /** The skinned mesh this pose belongs to. */
  readonly mesh: ISkinPoseMesh;

  /** Posed local positions under the key, three per vertex. */
  posed: Float32Array;

  /** Unpadded posed box of the cache. */
  readonly extent: THREE.Box3;

  /** Largest distance of a cached vertex from the centre of extent. */
  radius: number;

  /** What the last blend found out for the rounding bound. */
  reach: ISkinPoseReach;

  /** Whether `padding` and `certain` follow the matrices of the joint table. */
  rounded: boolean;

  /** Farthest that the float32 shader may draw a vertex from the cache. */
  padding: number;

  /** Farthest that the engine's blend in binary64 may put a vertex from the cache along an axis. */
  bodyError: number;

  /** What the cache decides about the picture and the body. */
  certain: ISkinCertainty;

  /** The influences and their sources, or null before any was read. */
  skin: ISkinPoseSkin | null;

  /** The position attribute the rest sphere was computed from. */
  restPosition: ISkinPosePosition | null;

  /** The rest positions' bounding sphere about their box centre. */
  readonly rest: THREE.Sphere;

  /** The skinning method the joint table was written for. */
  paletteMethod: ISkinPoseMesh["method"] | null;

  /** The skeleton the joint table was written from. */
  paletteSkeleton: THREE.Skeleton | null;

  /** Whether the joint table must be checked at the next query. */
  palettePending: boolean;

  /** The joint table, `SKIN_JOINT_STRIDE` entries per skeleton slot. */
  palette: Float64Array;

  /**
   * The bind matrix, its inverse and each weighted joint's world and inverse
   * rest matrices the joint table was written from, 16 elements each.
   */
  matrices: Float64Array;

  /** The position attribute the posed cache was computed from. */
  posePosition: ISkinPosePosition | null;

  /** The live morph targets the posed cache was computed with. */
  poseMorphs: ISkinPoseMorph[];

  /** Whether those morphs were relative. */
  poseMorphsRelative: boolean;

  /** The active sparse morph layout the posed cache was computed with, or null. */
  poseSparseMorphLayout: ISparseMorphLayout | null;

  /** The `ISparseMorphLayout.version` the posed cache was computed with, or `-1`. */
  poseSparseMorphVersion: number;

  /** The live sparse morph weights the posed cache was computed with. */
  poseSparseMorphWeights: number[];

  /**
   * Whether the joint-only sphere is usable, or undefined until computed for
   * the current key.
   */
  enclosure: boolean | undefined;

  /** The joint-only sphere when usable. */
  readonly envelope: THREE.Sphere;

  /**
   * Conservative morph displacement margin (`sum_t |w_t| * R_t`) baked into
   * `envelope`, metres.
   */
  envelopeMorphMargin: number;

  /** Per-pose reusable scratch workspace for {@link computeSkinPoseEnvelope}. */
  readonly envelopeWorkspace: ISkinEnvelopeWorkspace;

  /** Per-pose reusable matrix scratch for {@link writeSkinJoint}. */
  readonly jointMatrix: THREE.Matrix4;

  /** Per-pose reusable rotation scratch for {@link writeSkinJoint}. */
  readonly jointRotation: THREE.Quaternion;

  /** Per-pose cached per-target radii for the active sparse morph layout. */
  sparseMorphRadii:
    | {
        readonly layout: ISparseMorphLayout;
        readonly version: number;
        readonly radii: Float64Array;
      }
    | null;

  /** Per-pose cached per-target maxima for stock morph position attributes. */
  readonly stockMorphRadii: Map<
    SkinPoseAttribute,
    { readonly version: number; readonly radius: number }
  >;
}
