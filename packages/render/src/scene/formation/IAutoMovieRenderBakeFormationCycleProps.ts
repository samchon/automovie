import type {
  IAutoMovieFormationPoseTake,
  IAutoMovieModel,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderFormationMotion } from "./IAutoMovieRenderFormationMotion";

/**
 * One figure's rest model and ordered rigid parts used to bake its repertoire.
 * Geometry extraction precedes the bake because sampling changes the supplied
 * runtime object's pose and leaves it at the last sampled frame.
 */
export interface IAutoMovieRenderBakeFormationCycleProps {
  /** Caller-owned compiled model, with the skeleton and gait profiles it may have. */
  model: IAutoMovieModel;

  /**
   * Mutable built model initially at rest with world matrices current; the bake
   * samples poses through applyPose and leaves the final sample applied.
   */
  built: IAutoMovieRenderModelObject;

  /**
   * Rigid meshes in collectSceneMeshes traversal order, matching the flattened
   * geometry's part attribute. Their world-rest matrices are read before
   * poses.
   */
  parts: readonly THREE.Mesh[];

  /**
   * Even samples across one cycle; omission uses
   * AutoMovieRenderFormationCycleSamples.
   */
  samples?: number;

  /**
   * Cycles of given poses to bake instead of the model's gaits, each sampled at
   * its own poses' count (all the same count); the model's gaits when absent.
   */
  takes?: readonly IAutoMovieFormationPoseTake[];

  /**
   * Periods of compiled motions to bake beside `takes`, and instead of the model's
   * gaits. They need no skeleton.
   */
  motions?: readonly IAutoMovieRenderFormationMotion[];
}
