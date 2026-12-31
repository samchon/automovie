import type { AutoMovieGeometryMeshReduction } from "@automovie/geometry";
import type * as THREE from "three";

import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";

/**
 * Camera-independent certified automatic model LOD set derived via
 * `AutoMovieGeometryMeshReduction` (#8133 / #8763).
 *
 * Tier 0 is always the caller's full-resolution geometry (never mutated or
 * disposed by the LOD set). Coarser tiers exist only for profitable sources
 * whose two-sided geometric error passed `#8133` certification.
 */
export interface ICertifiedModelLod {
  /** Source full-resolution geometry (tier 0). */
  readonly sourceGeometry: THREE.BufferGeometry;
  /** Triangle count of tier 0. */
  readonly sourceTriangles: number;
  /** Ordered tiers starting at index 0 (full) followed by increasingly coarse certified tiers. */
  readonly tiers: readonly ICertifiedModelLod.ITier[];
  /** Number of geometric reduction calls attempted during preparation. */
  readonly reductionAttempts: number;
  /** Number of coarser tiers that passed geometric certification and reduced triangle count. */
  readonly certifiedTiers: number;
  /** True when preparation skipped reduction because expectedUses < minUses. */
  readonly skippedUnprofitable: boolean;
  /** Current host/device geometry bytes retained by generated reduced tiers (0 after dispose). */
  readonly retainedBytes: number;
  /** Peak host/device geometry bytes allocated by generated reduced tiers. */
  readonly peakBytes: number;
  /** Attach this certified LOD descriptor to a mesh for per-pass selection. */
  attach(
    mesh: THREE.Mesh,
    options?: ICertifiedModelLod.IAttachOptions,
  ): void;
  /** Detach this certified LOD descriptor from a mesh. */
  detach(mesh: THREE.Mesh): void;
  /** Dispose all generated reduced geometries and release retained bytes to zero. */
  dispose(): void;
}

export namespace ICertifiedModelLod {
  /** One tier in a certified model LOD set. */
  export interface ITier {
    readonly tierIndex: number;
    readonly geometry: THREE.BufferGeometry;
    readonly triangles: number;
    /** Null for full-resolution tier 0; camera-independent certificate for reduced tiers. */
    readonly certificate: AutoMovieGeometryMeshReduction.ICertificate | null;
    /**
     * Upper bound in degrees of the turn of a face or drawn normal anywhere on the tier, 0 for tier 0.
     *
     * The certificate names the greatest turn at the source vertices alone.
     */
    readonly maxNormalAngleDegrees: number;
    /** Bytes owned by this tier's generated buffers (0 for caller-owned full or authored geometry). */
    readonly bytes: number;
    /** True when supplied as an authored candidate tier rather than generated. */
    readonly authored: boolean;
  }

  /** Optional authored candidate tier to certify independently via `#8133`. */
  export interface IAuthoredTier {
    readonly geometry: THREE.BufferGeometry;
    readonly reduced: AutoMovieGeometryMeshReduction.IReduced;
    readonly error: number;
  }

  /** Preparation inputs for camera-independent automatic model LOD. */
  export interface IPrepareProps {
    readonly geometry: THREE.BufferGeometry;
    /** Requested local-space geometric error thresholds (ascending coarseness). */
    readonly errors: readonly number[];
    /** Expected reuse count; sources below `minUses` (default 2) skip reduction. */
    readonly expectedUses?: number;
    /** Minimum reuse count required for profitability (defaults to 2). */
    readonly minUses?: number;
    /** Optional locked vertices (contacts, creases, authored features). */
    readonly lockedVertices?: Iterable<number>;
    /** Optional per-triangle face/material groups whose boundaries remain locked. */
    readonly faceGroups?: ArrayLike<number>;
    /** Optional authored reduced candidate tiers independently certified via `#8133`. */
    readonly authoredTiers?: readonly IAuthoredTier[];
  }

  /** Viewport dimensions in physical pixels. */
  export interface IViewport {
    readonly width: number;
    readonly height: number;
  }

  /** Mutable promotion counter shared across one scene evaluation pass. */
  export interface IPromotionBudget {
    remaining: number;
  }

  /** Per-mesh view and certification options stored when attaching LOD. */
  export interface IAttachOptions {
    readonly maxPixelError?: number;
    readonly maxNormalAngleDegrees?: number;
    readonly deformationMargin?: number;
    readonly lensErrorPixels?: number;
    readonly silhouetteOwnershipChanged?: boolean;
    readonly hasAlphaHoles?: boolean;
    readonly requireExact?: boolean;
    readonly nextCamera?: THREE.Camera;
    readonly previousTier?: number;
  }

  /** Selection inputs for certifying one mesh against one camera and pass. */
  export interface ISelectProps {
    readonly lod: ICertifiedModelLod;
    readonly mesh: THREE.Mesh;
    readonly camera: THREE.Camera;
    readonly viewport: IViewport | null;
    readonly pass: IConservativeVisibilityPlan.PassKind;
    /** True when the renderer renders shadow maps during this pass (`WebGLRenderer.shadowMap.enabled`). */
    readonly shadowsActive?: boolean;
    /** True when this draw is a face of a panorama pass. */
    readonly panorama?: boolean;
    readonly options?: IAttachOptions;
    readonly promotionBudget?: IPromotionBudget;
  }

  /** Ordered diagnostic finding emitted on fallback or refusal. */
  export interface IFinding {
    readonly code:
      | "lod-exact-pass"
      | "lod-unproved-view"
      | "lod-certification-rejected"
      | "lod-promotion-budget-fallback-full";
    readonly mesh: string;
    readonly reason: string;
  }

  /** Result of selecting a certified LOD tier for one mesh and view. */
  export interface ISelection {
    readonly tierIndex: number;
    readonly geometry: THREE.BufferGeometry;
    readonly triangles: number;
    readonly fallbackToFull: boolean;
    readonly reason: string;
    readonly projectedCertificate: AutoMovieGeometryMeshReduction.IProjectedErrorCertificate | null;
    readonly findings: readonly IFinding[];
  }

  /** Scoped geometry swap entry consumed by `withScopedGeometry`. */
  export interface IGeometryOverride {
    readonly mesh: THREE.Mesh;
    readonly geometry: THREE.BufferGeometry;
  }

  /** Scene-wide LOD selection summary returned by `collectModelLodOverrides`. */
  export interface ISceneSelection {
    readonly overrides: readonly IGeometryOverride[];
    readonly evaluatedMeshes: number;
    readonly reducedMeshes: number;
    readonly fallbackMeshes: number;
    readonly fullTriangles: number;
    readonly drawnTriangles: number;
    readonly findings: readonly IFinding[];
  }
}
