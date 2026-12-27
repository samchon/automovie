import type {
  IAutoMovieDepthRange,
  IAutoMovieInspectionPass,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IGuardRenderModeRetirementAttempt } from "../../internal/render-modes/IGuardRenderModeRetirementAttempt";
import { applyRenderMode } from "../../internal/render-modes/applyRenderMode";
import { guardRenderModeRetirement } from "../../internal/render-modes/guardRenderModeRetirement";
import { markSceneHelper } from "../../internal/render-modes/markSceneHelper";
import { overrideRenderModeMaterials } from "../../internal/render-modes/overrideRenderModeMaterials";
import { restoreRenderModeState } from "../../internal/render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../../internal/render-modes/restoreSceneRenderModeOnce";
import type { AutoMovieRenderSceneResource } from "../assembly/AutoMovieRenderSceneResource";
import type { IAutoMovieRenderModeHandle } from "./IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "./IAutoMovieRenderPass";

/** Public operations for Auto Movie Scene Render Mode. */
export namespace AutoMovieRenderSceneRenderMode {
  /** Direct-embedder overrides of a guide pass's defaults. */
  export interface IApplyOptions {
    /**
     * Camera-space depth range of the depth pass: both ends and the law, or
     * the far end in metres of a linear range from the camera; linear between
     * the camera's clip planes when absent.
     */
    depthRange?: number | IAutoMovieDepthRange;
    /**
     * Width of the outline pass's lines in pixels; defaults to
     * `AutoMovieRenderEdgeWidth`.
     */
    edgeWidth?: number;
    /**
     * Values of the pass's settings by their ids, which win over the options
     * above; the pass's defaults for those left out.
     */
    values?: IAutoMovieInspectionPass.IValues;
    /** Passes the subject adds, which `mode` can name; none when absent. */
    passes?: readonly IAutoMovieRenderPass[];
  }

  /** What a pass of swapped materials draws each mesh with. */
  export interface IReplaceMaterialsProps {
    /** The scene whose meshes take the materials. */
    scene: THREE.Scene;
    /** Id of the pass, which the returned handle carries. */
    mode: string;
    /** Make the material that replaces one of a mesh. */
    make: (original: THREE.Material) => THREE.Material;
    /** The meshes that keep their own materials; none when absent. */
    keep?: (mesh: THREE.Mesh) => boolean;
  }

  /** One scene mode restoration that `guardRetirement` runs and records. */
  export type IRetirementAttempt = IGuardRenderModeRetirementAttempt;

  /** Apply one pass to a scene reversibly, by its id. */
  export function apply(
    scene: THREE.Scene,
    mode: string,
    options?: IApplyOptions,
  ): IAutoMovieRenderModeHandle {
    return applyRenderMode(scene, mode, options);
  }

  /**
   * Draw every mesh with a material of a pass's own and return what puts the
   * originals back, for the `apply` of a pass a subject adds.
   *
   * A replacement keeps the original's cut-outs and sidedness and the mesh's
   * bound vertex deformations, so the pass shows the surfaces beauty shows. The
   * replacements are disposed after the next picture of the same mode, or with
   * an original, so that their shader programs last from picture to picture.
   */
  export function replaceMaterials(
    props: IReplaceMaterialsProps,
  ): IAutoMovieRenderModeHandle {
    return overrideRenderModeMaterials(
      props.scene,
      props.mode,
      props.make,
      props.keep === undefined ? {} : { keep: props.keep },
    );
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
