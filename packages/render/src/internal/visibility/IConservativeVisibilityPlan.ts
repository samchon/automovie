import type * as THREE from "three";

/**
 * Conservative per-pass, per-view visibility plan for scene candidates (#8762).
 *
 * Unknown bounds, non-finite extents, panorama/probe/reflection passes and
 * unproved occlusion always fall back to drawing the original object.
 */
export interface IConservativeVisibilityPlan {
  readonly pass: IConservativeVisibilityPlan.PassKind;
  readonly decisions: readonly IConservativeVisibilityPlan.IDecision[];
  readonly beautyVisible: number;
  readonly shadowOnly: number;
  readonly culled: number;
}

export namespace IConservativeVisibilityPlan {
  export type PassKind =
    | "beauty"
    | "shadow"
    | "probe"
    | "reflection"
    | "structural";

  export interface IOpaqueOcclusionCertificate {
    /** Every projected sample of the candidate is covered by opaque occluders. */
    readonly completeCoverage: boolean;
    /** Conservative minimum candidate depth strictly exceeds conservative maximum occluder depth. */
    readonly conservativeDepth: boolean;
  }

  export interface ICandidate {
    readonly id: string;
    readonly object?: THREE.Object3D;
    /** World bounding sphere or box, or null when bounds are unknown. */
    readonly bounds: THREE.Sphere | THREE.Box3 | null;
    /** Whether the candidate casts shadows into lit views. */
    readonly castShadow?: boolean;
    /** Explicit flag when dynamic/deforming bounds are not conservatively certified. */
    readonly unknownBounds?: boolean;
    /** Extra radius margin (metres) covering animated deformation or shutter travel. */
    readonly deformationPadding?: number;
    /** Optional conservative opaque occlusion proof; omitted or incomplete means draw. */
    readonly opaqueOcclusion?: IOpaqueOcclusionCertificate;
  }

  export type Reason =
    | "in-view"
    | "unknown-bounds"
    | "pass-requires-all"
    | "shadow-only"
    | "occluded"
    | "outside-frustum";

  export interface IDecision {
    readonly id: string;
    readonly object?: THREE.Object3D;
    readonly beauty: boolean;
    readonly shadow: boolean;
    readonly reason: Reason;
  }
}
