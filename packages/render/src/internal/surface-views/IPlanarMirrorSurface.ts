import type { IAutoMovieMaterial } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";

/**
 * Prepared planar mirror / still-water reflection controller exposing a
 * `placedSteps` prepare step, per-frame work counters and honest findings for
 * non-planar or unsupported reflective surfaces (#8800 G1).
 */
export interface IPlanarMirrorSurface {
  /** Prepared `placedSteps` entry drawing visible mirrors into their reflection targets. */
  readonly step: IAutoMovieRenderDrawScene.IPrepareStep<IPlanarMirrorSurface.IRenderer>;
  /** Number of mirror reflection views rendered on the most recent step run. */
  readonly renderedViews: number;
  /** Number of hidden or off-screen mirrors skipped with zero draw work on the last run. */
  readonly skippedMirrors: number;
  /** Non-planar or unsupported reflective surface findings. */
  readonly findings: readonly IPlanarMirrorSurface.IFinding[];
  /** Candidate ids drawn during the most recent reflection views, keyed by mirror id. */
  readonly drawnByMirror: ReadonlyMap<string, readonly string[]>;
  /** Scan `scene` for newly mounted reflective meshes (e.g. after environment placement). */
  sync?(): void;
  /** Dispose allocated reflection render targets. */
  dispose(): void;
}

export namespace IPlanarMirrorSurface {
  /** Minimal renderer surface required to render planar mirror reflection targets. */
  export interface IRenderer extends IAutoMovieRenderDrawScene.IStepRenderer {
    clippingPlanes?: THREE.Plane[];
    render(scene: THREE.Scene, camera: THREE.Camera): void;
  }

  /** Diagnostic finding for a reflective surface that cannot be drawn flat (e.g. curved glass). */
  export interface IFinding {
    readonly mirrorId: string;
    readonly reason: string;
  }

  /** Configuration for preparing planar mirror reflection steps over a scene. */
  export interface IPrepareProps {
    readonly scene: THREE.Scene;
    readonly camera: () => THREE.Camera;
    /** Target texture width/height in pixels (defaults to 512). */
    readonly resolution?: number;
    /** Optional explicit reflection spec override keyed by mesh. */
    readonly reflections?: ReadonlyMap<THREE.Mesh, IAutoMovieMaterial.IReflection>;
  }
}
