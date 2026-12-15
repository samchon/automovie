import type { AutoMovieGuidePass } from "@automovie/interface";
import type * as THREE from "three";

import type { IGuardRenderModeRetirementAttempt } from "../../internal/render-modes/IGuardRenderModeRetirementAttempt";
import { applyRenderMode } from "../../internal/render-modes/applyRenderMode";
import { guardRenderModeRetirement } from "../../internal/render-modes/guardRenderModeRetirement";
import { restoreRenderModeState } from "../../internal/render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../../internal/render-modes/restoreSceneRenderModeOnce";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";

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
  export type IRetirementAttempt = IGuardRenderModeRetirementAttempt;

  /** Apply one reversible guide-pass render mode to a scene. */
  export function apply(
    scene: THREE.Scene,
    mode: AutoMovieGuidePass,
    options?: IApplyOptions,
  ): IAutoMovieRenderModeHandle {
    return applyRenderMode(scene, mode, options);
  }
  /** Attempt every restoration and throw any collected failures. */
  export const restoreState: typeof restoreRenderModeState =
    restoreRenderModeState;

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
