import type { AutoMovieGuidePass } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";
import { applyRenderMode as applyRenderModeImplementation } from "./internal/applyRenderMode";
import { guardRenderModeRetirement as guardRenderModeRetirementImplementation } from "./internal/guardRenderModeRetirement";
import { restoreRenderModeOnce as restoreRenderModeOnceImplementation } from "./internal/restoreRenderModeOnce";
import { restoreRenderModeState as restoreRenderModeStateImplementation } from "./internal/restoreRenderModeState";

/** Public operations for Auto Movie Scene Render Mode. */
export namespace AutoMovieRenderSceneRenderMode {
  /** Direct-embedder overrides of a guide pass's defaults. */
  export interface IApplyOptions {
    /**
     * Camera-space depth range of the depth pass, metres; defaults to
     * `AutoMovieRenderDepthNormalizationRange`.
     */
    depthRange?: number;
    /**
     * Model-space normal extrusion of the outline pass; defaults to
     * `AutoMovieRenderEdgeWidth`.
     */
    edgeWidth?: number;
  }

  /** One scene mode restoration that `guardRetirement` runs and records. */
  export interface IRetirementAttempt {
    /** Restore the mode's owned material swaps and created materials. */
    run: () => void;
    /**
     * The failure that started the retirement, reported before cleanup
     * failures; the guard throws it after a successful restoration.
     */
    primary?: AutoMovieRenderSceneResource.IPrimaryFailure;
  }

  /** Apply one reversible guide-pass render mode to a scene. */
  export function apply(
    scene: THREE.Scene,
    mode: AutoMovieGuidePass,
    options?: IApplyOptions,
  ): IAutoMovieRenderModeHandle {
    return applyRenderModeImplementation(scene, mode, options);
  }

  /** Restore every independent mode state operation, then report failures. */
  export function restoreState(
    operations: readonly (() => void)[],
    primary: AutoMovieRenderSceneResource.IPrimaryFailure,
  ): never;

  /**
   * Restore every independent mode state operation, then throw a single failure
   * as it is, or several as one `AggregateError`.
   */
  export function restoreState(operations: readonly (() => void)[]): void;
  export function restoreState(
    operations: readonly (() => void)[],
    primary?: AutoMovieRenderSceneResource.IPrimaryFailure,
  ): void {
    if (primary === undefined)
      return restoreRenderModeStateImplementation(operations);
    return restoreRenderModeStateImplementation(operations, primary);
  }

  /** Guard new mode work while a scene mode restoration is active or failed. */
  export function guardRetirement(
    scene: THREE.Scene,
    attempt?: IRetirementAttempt,
  ): void {
    guardRenderModeRetirementImplementation(scene, attempt);
  }

  /**
   * Attempt one synchronous restoration once. Later calls preserve its original
   * failure instead of reporting success or retrying a partially released
   * resource; reentrant calls do not start a second attempt.
   */
  export function restoreOnce(fn: () => void): () => void {
    return restoreRenderModeOnceImplementation(fn);
  }
}
