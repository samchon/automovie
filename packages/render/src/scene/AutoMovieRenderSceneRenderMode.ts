import type { AutoMovieGuidePass } from "@automovie/interface";
import type * as THREE from "three";
import type { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";
import { applyRenderMode } from "../internal/render-modes/applyRenderMode";
import type { IGuardRenderModeRetirementAttempt } from "../internal/render-modes/IGuardRenderModeRetirementAttempt";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";
import { guardRenderModeRetirement } from "../internal/render-modes/guardRenderModeRetirement";
import { restoreSceneRenderModeOnce } from "../internal/render-modes/restoreSceneRenderModeOnce";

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
    return applyRenderMode(scene, mode, options);
  }
  /** Attempt every restoration and throw any collected failures. */
  export const restoreState: typeof restoreRenderModeState =
    restoreRenderModeState;

  /** Guard new mode work while a scene mode restoration is active or failed. */
  export function guardRetirement(
    scene: THREE.Scene,
    attempt?: IGuardRenderModeRetirementAttempt,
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
