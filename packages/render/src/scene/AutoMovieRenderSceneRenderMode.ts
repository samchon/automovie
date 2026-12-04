import type { AutoMovieGuidePass } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderSceneResource } from "./AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";
import { applyRenderMode } from "../internal/render-modes/applyRenderMode";
import { restoreRenderModeState } from "../internal/render-modes/restoreRenderModeState";

/*
 * The scene userData key of its active or failed restoration record, which
 * retains the original restoration population.
 */
const RETIRING: string = "automovieRenderModeRetirement";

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
    if (primary === undefined) return restoreRenderModeState(operations);
    return restoreRenderModeState(operations, primary);
  }

  /** Guard new mode work while a scene mode restoration is active or failed. */
  export function guardRetirement(
    scene: THREE.Scene,
    attempt?: IGuardRenderModeRetirementAttempt,
  ): void {
    const previous: IRetirement | undefined = scene.userData[RETIRING];
    if (previous !== undefined) {
      if (attempt === undefined || !previous.active) throw previous.error;
      // An outer Edge owner must still retire its already-owned fill; the parent callback retains that handle and collects the nested cause.
      if (attempt.primary === undefined) attempt.run();
      else restoreRenderModeState([attempt.run], attempt.primary);
      return;
    }
    if (attempt === undefined) return;
    const current: IRetirement = {
      run: attempt.run,
      active: true,
      error: new Error("The scene's pass resources are still being restored."),
    };
    scene.userData[RETIRING] = current;
    try {
      current.run();
    } catch (error) {
      current.active = false;
      if (attempt.primary === undefined) current.error = error;
      else {
        try {
          restoreRenderModeState(
            [
              (): never => {
                throw error;
              },
            ],
            attempt.primary,
          );
        } catch (failure) {
          current.error = failure;
        }
      }
      throw current.error;
    }
    delete scene.userData[RETIRING];
    if (attempt.primary !== undefined) throw attempt.primary.error;
  }

  /**
   * Attempt one synchronous restoration once. Later calls preserve its original
   * failure instead of reporting success or retrying a partially released
   * resource; reentrant calls do not start a second attempt.
   */
  export function restoreOnce(fn: () => void): () => void {
    let done: boolean = false;
    let failure: IRestoreRenderModeOnceFailure | undefined;
    return (): void => {
      if (done) {
        if (failure !== undefined) throw failure.error;
        return;
      }
      done = true;
      try {
        fn();
      } catch (error) {
        failure = { error };
        throw error;
      }
    };
  }
}

/*
 * One active or failed installation's restoration record.
 */
interface IRetirement {
  /*
   * The restoration of the installation's swaps and created materials.
   */
  run: () => void;

  /*
   * Whether the restoration is still running.
   */
  active: boolean;

  /*
   * The refusal a later pass receives.
   */
  error: unknown;
}

interface IGuardRenderModeRetirementAttemptPrimary {
  error: unknown;
}

interface IGuardRenderModeRetirementAttempt {
  run: () => void;
  primary?: IGuardRenderModeRetirementAttemptPrimary;
}

interface IRestoreRenderModeOnceFailure {
  error: unknown;
}
