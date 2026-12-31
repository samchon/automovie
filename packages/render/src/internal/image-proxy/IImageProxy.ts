import type * as THREE from "three";

import type { ICertifiedModelLod } from "../model-lod/ICertifiedModelLod";
import type { IConservativeVisibilityPlan } from "../visibility/IConservativeVisibilityPlan";

/**
 * Cost-bounded baked image proxy owner managing lazy atlas baking, strict
 * observation validation, edit/relighting invalidation and exact host/device
 * byte accounting (#8764).
 */
export interface IImageProxy {
  readonly id: string;
  readonly original: THREE.Object3D;
  /** Lightweight billboard quad mounted hidden beside original; null when refused. */
  readonly proxyMesh: THREE.Mesh | null;
  /** Admission and total-cost plan evaluated against full and reduced meshes. */
  readonly plan: IImageProxy.IPlan;
  /** True only when observation checks pass and total proxy work < best mesh work. */
  readonly admitted: boolean;
  /** Current validity state (becomes false immediately on edit or relighting invalidation). */
  readonly valid: boolean;
  /** Number of atlas bakes performed (0 for one-use / unprofitable refusal). */
  readonly bakeCount: number;
  /** Number of beauty draws served by the baked proxy. */
  readonly proxyDraws: number;
  /** Number of draws that fell back to exact original geometry. */
  readonly fallbackDraws: number;
  /** Active atlas storage bytes currently retained (0 when refused, invalidated or disposed). */
  readonly retainedBytes: number;
  /** Peak atlas storage bytes retained across lifetime. */
  readonly peakBytes: number;
  /** Total cumulative upload bytes transferred to the atlas texture. */
  readonly uploadBytes: number;
  /**
   * Evaluate whether `camera` and `pass` may use the baked proxy for one draw.
   * Performs lazy bake on first admitted use; returns false (keeping exact
   * original geometry) on any unsupported pass/view, parallax/roll/depth/continuity
   * violation or invalidation.
   */
  evaluateForView(
    camera: THREE.Camera,
    pass: IImageProxy.PassKind,
    options?: {
      readonly shadowsActive?: boolean;
      readonly panorama?: boolean;
      readonly sceneLightingDigest?: string;
      /** Pixels the camera is drawn into. Without them a texel of the atlas counts as a pixel. */
      readonly viewport?: ICertifiedModelLod.IViewport | null;
      /**
       * Whether another surface may reach into a ball in the world. The picture stands on
       * one plane, so its depth is wrong for such a surface. Absent, nothing reaches in.
       */
      readonly reached?: (
        original: THREE.Object3D,
        center: THREE.Vector3,
        radius: number,
      ) => boolean;
    },
  ): IImageProxy.IRuntimeDecision;
  /**
   * Check updated source, material or lighting digests and immediately release
   * stale atlas bytes if any digest changed.
   */
  invalidate(digests: IImageProxy.IDigests): boolean;
  /** Dispose proxy mesh, material, geometry and atlas texture (retainedBytes -> 0). */
  dispose(): void;
}

export namespace IImageProxy {
  /** Pass kinds evaluated by the proxy gate. */
  export type PassKind =
    | IConservativeVisibilityPlan.PassKind
    | "mask"
    | "flow"
    | "collision"
    | "exchange";

  /** Immutable content digests guarding proxy validity across edits and relighting. */
  export interface IDigests {
    readonly sourceDigest: string;
    readonly materialDigest: string;
    readonly lightingDigest: string;
  }

  /** Source geometry and observation traits evaluated before baking a proxy. */
  export interface ISource extends IDigests {
    readonly id: string;
    readonly fullTriangles: number;
    /** Optional `#8763` certified reduced mesh triangle count for total-cost comparison. */
    readonly reducedTriangles?: number;
    readonly bounds: THREE.Sphere;
    readonly hasAlphaHoles?: boolean;
    readonly deforming?: boolean;
    readonly dynamicRelighting?: boolean;
    readonly transparent?: boolean;
  }

  /** One planned view/use evaluated for observation preservation and total cost. */
  export interface IViewSample {
    readonly id: string;
    readonly pass: PassKind;
    readonly projection: "perspective" | "orthographic" | "panorama";
    readonly viewDirection: {
      readonly x: number;
      readonly y: number;
      readonly z: number;
    };
    /** Optional camera up vector in world space to validate roll parity. */
    readonly viewUp?: {
      readonly x: number;
      readonly y: number;
      readonly z: number;
    };
    readonly distance: number;
    readonly requiresDepth?: boolean;
    readonly requiresExact?: boolean;
  }

  /** Atlas baking, storage and tolerance parameters. */
  export interface IAtlasSpec {
    readonly width: number;
    readonly height: number;
    /** RGB encoding of the baked bytes. Alpha is always linear. */
    readonly colorSpace?: "srgb" | "srgb-linear";
    readonly bytesPerPixel?: number;
    /** Triangle-equivalent work of baking the source once into the atlas (defaults to fullTriangles). */
    readonly bakeWork?: number;
    /** Triangle-equivalent upload work (defaults to ceil(atlasStorageBytes / 64)). */
    readonly uploadWork?: number;
    /** Triangles drawn per proxy use (defaults to 2). */
    readonly proxyQuadTriangles?: number;
    /** Inclusive maximum camera angle deviation from baked view direction, in degrees. */
    readonly maxParallaxAngleDegrees: number;
    /** Inclusive maximum camera roll deviation around the view axis, in degrees (defaults to 0.5). */
    readonly maxRollDegrees?: number;
    /** Inclusive maximum distance ratio relative to baked distance (>= 1). */
    readonly maxScaleRatio: number;
    /**
     * Inclusive maximum on-axis front-vs-rear radial magnification parallax
     * ratio (defaults to 0.005, matching the 0.5% visual approximation bound).
     */
    readonly maxRadialParallaxRatio?: number;
    /** Optional maximum angular jump between consecutive uses for temporal continuity. */
    readonly maxTemporalAngleStepDegrees?: number;
    /** Optional hard cap on atlas storage bytes. */
    readonly maxAtlasBytes?: number;
  }

  /** Per-view decision in a proxy eligibility plan. */
  export interface IViewDecision {
    readonly id: string;
    readonly useProxy: boolean;
    readonly reason:
      | "admitted"
      | "exact-pass-required"
      | "unsupported-view"
      | "observation-unpreserved"
      | "relighting-invalidated"
      | "parallax-exceeded"
      | "depth-scale-exceeded"
      | "temporal-continuity-exceeded";
  }

  /** Complete admission and total-cost comparison plan. */
  export interface IPlan {
    readonly admitted: boolean;
    readonly reason:
      | "admitted"
      | "one-use-unprofitable"
      | "unprofitable-vs-mesh"
      | "atlas-budget-exceeded"
      | "observation-unpreserved";
    readonly eligibleUses: number;
    readonly rejectedUses: number;
    readonly fullWork: number;
    readonly reducedWork: number;
    readonly bestMeshWork: number;
    readonly bakeWork: number;
    readonly uploadWork: number;
    readonly proxyDrawWork: number;
    readonly fallbackWork: number;
    readonly proxyTotalWork: number;
    readonly atlasStorageBytes: number;
    readonly uploadBytes: number;
    readonly referenceDirection: {
      readonly x: number;
      readonly y: number;
      readonly z: number;
    } | null;
    readonly referenceUp: {
      readonly x: number;
      readonly y: number;
      readonly z: number;
    } | null;
    readonly referenceProjection: "perspective" | "orthographic" | null;
    readonly referenceDistance: number | null;
    readonly decisions: readonly IViewDecision[];
  }

  /** Input to plan image proxy eligibility and total cost. */
  export interface IPlanProps {
    readonly source: ISource;
    readonly uses: readonly IViewSample[];
    readonly atlas: IAtlasSpec;
  }

  /** Input to prepare a mounted image proxy owner. */
  export interface IPrepareProps extends IPlanProps {
    readonly original: THREE.Object3D;
    /** Source-derived RGBA bake callback producing width * height * 4 bytes; required to admit live proxy draws. */
    readonly bakePixels?: (width: number, height: number) => Uint8Array;
  }

  /** Result of evaluating a prepared proxy for one live draw call. */
  export interface IRuntimeDecision {
    readonly useProxy: boolean;
    readonly reason: string;
  }
}
