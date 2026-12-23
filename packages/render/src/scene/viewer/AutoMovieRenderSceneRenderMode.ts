import type {
  AutoMovieGuidePass,
  IAutoMovieDepthRange,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IGuardRenderModeRetirementAttempt } from "../../internal/render-modes/IGuardRenderModeRetirementAttempt";
import { applyRenderMode } from "../../internal/render-modes/applyRenderMode";
import { guardRenderModeRetirement } from "../../internal/render-modes/guardRenderModeRetirement";
import { markSceneHelper } from "../../internal/render-modes/markSceneHelper";
import { restoreRenderModeState } from "../../internal/render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../../internal/render-modes/restoreSceneRenderModeOnce";
import type { AutoMovieRenderSceneResource } from "../assembly/AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";

/** Public operations for Auto Movie Scene Render Mode. */
export namespace AutoMovieRenderSceneRenderMode {
  /** Direct-embedder overrides of a guide pass's defaults. */
  export interface IApplyOptions {
    /**
     * Camera-space depth range of the depth pass: both ends and the law, or
     * the far end in metres of a linear range from the camera; defaults to
     * `AutoMovieRenderDepthNormalizationRange`.
     */
    depthRange?: number | IAutoMovieDepthRange;
    /**
     * Model-space normal extrusion of the outline pass; defaults to
     * `AutoMovieRenderEdgeWidth`.
     */
    edgeWidth?: number;
  }

  /** One scene mode restoration that `guardRetirement` runs and records. */
  export type IRetirementAttempt = IGuardRenderModeRetirementAttempt;

  /** Apply one reversible guide-pass render mode to a scene. */
  export function apply(
    scene: THREE.Scene,
    mode: AutoMovieGuidePass,
    options?: IApplyOptions,
  ): IAutoMovieRenderModeHandle {
    return applyRenderMode(scene, mode, options);
  }

  /**
   * Mark an object and everything beneath it as helpers, such as a floor grid:
   * drawn in the beauty picture and left out of every guide pass.
   *
   * A guide pass draws every other mesh and instance. It cannot draw a point
   * cloud, line or sprite, so it leaves an unmarked one out and names it in the
   * handle's `omitted`. Mark an object after its children are attached.
   */
  export function markHelper(object: THREE.Object3D): void {
    markSceneHelper(object);
  }

  /** Attempt every restoration and throw any collected failures. */
  export function restoreState(
    operations: readonly (() => void)[],
    primary: AutoMovieRenderSceneResource.IPrimaryFailure,
  ): never;
  export function restoreState(operations: readonly (() => void)[]): void;
  export function restoreState(
    operations: readonly (() => void)[],
    primary?: AutoMovieRenderSceneResource.IPrimaryFailure,
  ): void {
    if (primary === undefined) restoreRenderModeState(operations);
    else restoreRenderModeState(operations, primary);
  }

  /** Guard new mode work while a scene mode restoration is active or failed. */
  export function guardRetirement(
    scene: THREE.Scene,
    attempt?: IRetirementAttempt,
  ): void {
    guardRenderModeRetirement(scene, attempt);
  }

  /**
   * Attempt one synchronous restoration once. Later calls preserve its original
   * failure instead of reporting success or retrying a partially released
   * resource; reentrant calls do not start a second attempt.
   */
  export function restoreOnce(fn: () => void): () => void {
    return restoreSceneRenderModeOnce(fn);
  }
}
