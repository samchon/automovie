import type { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieSkinRig,
  IAutoMovieSkinTrack,
} from "@automovie/interface";

import type { IAutoMovieRenderModelInstance } from "../../scene/mesh/IAutoMovieRenderModelInstance";
import type { IAutoMovieRenderShapeMorphDelta } from "../../scene/skeletal/IAutoMovieRenderShapeMorphDelta";

/** Draws the skins of one copy of a model, with what is solved for them beyond their weights. */
export interface IModelSkinDrawing {
  /**
   * Whether the model has a skin that solves contacts, folds or strain at a pose. Any other
   * skin follows its joints alone until a track moves it.
   */
  readonly solves: boolean;

  /**
   * Solve the skins at a pose and draw them. What a track laid on any other skin goes to its rest.
   *
   * The weights of the morph targets are read off the drawn meshes, whoever has set them.
   *
   * @param onContact Hears for each skin how long it took, how many regions of its contact were
   *   compared and how many vertices the contact and the strain moved.
   */
  readonly pose: (
    posed: AutoMovieGeometryRigPoseOperations.IPosedRig,
    onContact?: Parameters<IAutoMovieRenderModelInstance["applyPose"]>[1],
  ) => void;

  /**
   * Draw the skins at a second of solved tracks. One without a track is at rest.
   *
   * @param side The side that is read where the surface jumps.
   */
  readonly play: (
    tracks: readonly IAutoMovieSkinTrack[],
    second: number,
    side: AutoMovieCompilerSide,
  ) => void;

  /** Whether a part has a skin over the links of the rig. */
  readonly has: (part: string) => boolean;

  /** Take the positions and normals of another shape. What was displaced goes to its rest. */
  readonly reshape: (
    part: string,
    positions: ArrayLike<number>,
    normals: ArrayLike<number>,
  ) => void;

  /** Take other displacements of morph targets. */
  readonly retarget: (
    part: string,
    deltas: readonly IAutoMovieRenderShapeMorphDelta[],
  ) => void;

  /** Take the rig of another shape. */
  readonly rebind: (rig: IAutoMovieSkinRig) => void;
}
