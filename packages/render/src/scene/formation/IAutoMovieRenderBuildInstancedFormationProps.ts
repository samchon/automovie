import type {
  IAutoMovieCompiledFormation,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderFormationMotion } from "./IAutoMovieRenderFormationMotion";

/**
 * Compiled formation, prototype models and sparse scene participants. Model and
 * scene-object maps stay caller-owned; construction binds compact membership
 * and motion inputs before creating persistent tier batches.
 */
export interface IAutoMovieRenderBuildInstancedFormationProps {
  /**
   * Compiled compact identity, layout, anchor and available tiers.
   */
  formation: IAutoMovieCompiledFormation;

  /**
   * Actual runtime models keyed by the identities referenced by those tiers.
   */
  models: ReadonlyMap<string, IAutoMovieModel>;

  /**
   * Compiled motions that the members repeat, by the id of the runtime model. A cue
   * selects one by its name, and without a cue the first is played. A model that is
   * not listed repeats the gaits it declares.
   */
  cycles?: ReadonlyMap<string, readonly IAutoMovieRenderFormationMotion[]>;

  /**
   * Authored group cues sampled for placement and shared gait cadence.
   */
  motions?: readonly IAutoMovieFormationMotion[];

  /**
   * Sparse per-member cues, so one member of a crowd can do what its neighbours
   * do not: leave, stop, step out, or stop being drawn at all.
   *
   * Read once, here. Which members the cues single out is settled while the
   * batches are built, so a caller that swapped this list afterwards would be
   * sampling cues against a set of exceptions that no longer answers to them;
   * rebuild the unit instead.
   */
  slotMotions?: readonly IAutoMovieFormationSlotMotion[];

  /**
   * Explicit scene wrappers keyed by promoted hero actor id.
   */
  heroObjects?: ReadonlyMap<string, THREE.Object3D>;

  /**
   * Pose-root objects whose actual world positions drive hero culling.
   */
  heroVisualObjects?: ReadonlyMap<string, THREE.Object3D>;
}
