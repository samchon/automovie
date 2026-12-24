import type * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderFormationMotion } from "./IAutoMovieRenderFormationMotion";

/**
 * One model at rest, its ordered rigid parts and the motions that a crowd of it
 * repeats. Extract the geometry before the bake, which leaves the object at the
 * last sample.
 */
export interface IAutoMovieRenderBakeFormationCycleProps {
  /** Built model at rest with its world matrices current. The bake moves it. */
  built: IAutoMovieRenderModelObject;

  /**
   * Rigid meshes in collectSceneMeshes traversal order, matching the flattened
   * geometry's part attribute. Their world-rest matrices are read before any
   * motion.
   */
  parts: readonly THREE.Mesh[];

  /**
   * Even samples across each motion that states none; omission uses
   * AutoMovieRenderFormationCycleSamples.
   */
  samples?: number;

  /**
   * Periods of compiled motions. They need no skeleton. Without any there is no
   * cycle, and a crowd stands at rest.
   */
  motions?: readonly IAutoMovieRenderFormationMotion[];
}
