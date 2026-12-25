import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFormationMotionSegment,
  IAutoMovieResult,
} from "@automovie/interface";
import type * as THREE from "three";

import { applyFormationClipCadence as applyFormationClipCadenceImplementation } from "../../internal/formation-instancing/applyFormationClipCadence";
import { bakeFormationClip as bakeFormationClipImplementation } from "../../internal/formation-instancing/bakeFormationClip";
import { createFormationClipShadowMaterials as createFormationClipShadowMaterialsImplementation } from "../../internal/formation-instancing/createFormationClipShadowMaterials";
import { prepareApplyFormationClipCadence as prepareApplyFormationClipCadenceImplementation } from "../../internal/formation-instancing/prepareApplyFormationClipCadence";
import { readBoundFormationClip } from "../../internal/formation-instancing/readBoundFormationClip";
import { reportSceneRetirement } from "../../internal/scene-assembly/reportSceneRetirement";
import type { IAutoMovieRenderBakeFormationClipProps } from "./IAutoMovieRenderBakeFormationClipProps";
import type { IAutoMovieRenderFormationCadence } from "./IAutoMovieRenderFormationCadence";
import type { IAutoMovieRenderFormationClip } from "./IAutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClipTake } from "./IAutoMovieRenderFormationClipTake";

/** Public operations for Auto Movie Render Formation Cycle. */
export namespace AutoMovieRenderFormationClip {
  /** Owned depth and distance projections for one cycle tier and its palette. */
  export type IShadowMaterials = {
    /** Depth projection used by directional and spot shadow maps. */
    depth: THREE.MeshDepthMaterial;
    /** Distance projection used by point light shadow maps. */
    distance: THREE.MeshDistanceMaterial;
    /**
     * Select the palette identity before drawing with the corresponding
     * material.
     */
    beforeDraw: (
      /** Shadow material selected for this draw. */
      material: THREE.Material,
      /** Beauty material represented by the geometry group. */
      paletteMaterial: THREE.Material,
    ) => void;
    /** Dispose both owned projection materials through resource retirement. */
    dispose: () => void;
  };

  /** Create this cycle tier's owned shadow projections and palette selector. */
  export function createFormationClipShadowMaterials(
    cycle: IAutoMovieRenderFormationClip,
    palette: readonly THREE.Material[],
  ): IShadowMaterials {
    return createFormationClipShadowMaterialsImplementation(cycle, palette);
  }

  /**
   * Bake periods of compiled motions into rigid part-matrix tables.
   *
   * `built` must be at rest with its world matrices current, because the merged
   * geometry was baked from these rest matrices. What is stored per sample is
   * the transform that carries a vertex at rest to where the motion puts it. The
   * object is left at the last sample, so extract geometry before baking.
   *
   * The table holds even samples of the motion, and the picture blends between
   * two of them. Its textures belong to the caller. Without a motion there is no
   * cycle. A motion that cannot be used throws; `prepareFormationClip` tells of
   * it beside the cycles that can.
   */
  export function bakeFormationClip(
    input: IAutoMovieRenderBakeFormationClipProps,
  ): IAutoMovieRenderFormationClip | null {
    const baked: IAutoMovieResult<
      IAutoMovieRenderFormationClip | null,
      IAutoMovieConstraintError
    > = bakeFormationClipImplementation(input);
    if (baked.success) return baked.value;
    const error: Error = new Error(baked.errors[0]!.reason);
    reportSceneRetirement(
      baked.value === null
        ? []
        : [...baked.value.takes.values()].map(
            (take: IAutoMovieRenderFormationClipTake): (() => void) => (): void =>
              take.texture.dispose(),
          ),
      { error },
    );
    throw error;
  }

  /** Bake the motions that can be used, and tell where the others cannot. */
  export function prepareFormationClip(
    input: IAutoMovieRenderBakeFormationClipProps,
  ): IAutoMovieResult<
    IAutoMovieRenderFormationClip | null,
    IAutoMovieConstraintError
  > {
    return bakeFormationClipImplementation(input);
  }

  /**
   * Write one unit's current cadence into the cells its materials read.
   *
   * Cadence integration selects a take and absolute advance/turn, then writes
   * two float cells and one texture cell per tier without per-member mutation.
   * This describes cadence uniforms only; culling, instance transforms and
   * draws remain additional work, and final pixels also depend on host scene
   * state.
   */
  export function applyFormationClipCadence(
    cycle: IAutoMovieRenderFormationClip,
    segments: readonly IAutoMovieFormationMotionSegment[],
  ): IAutoMovieRenderFormationCadence {
    return applyFormationClipCadenceImplementation(cycle, segments);
  }

  /** Prepare this tier's completed cadence history and its live uniform write. */
  export function prepareApplyFormationClipCadence(
    cycle: IAutoMovieRenderFormationClip,
    segments: AutoMovieGeometryPopulationFormation.IFormationCadenceReader,
  ): (t: number) => void {
    return prepareApplyFormationClipCadenceImplementation(cycle, segments);
  }

  /**
   * Read the cycle bound by the Viewer formation owner, or null when absent.
   * The metadata is an internal typed handoff; arbitrary foreign userData
   * values are not structurally admitted by this lookup.
   */
  export function formationClipOf(
    object: THREE.Object3D,
  ): IAutoMovieRenderFormationClip | null {
    return readBoundFormationClip(object);
  }
}
