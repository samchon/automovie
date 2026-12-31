import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieFormationMotion,
  IAutoMovieFormationSlotMotion,
  IAutoMovieModel,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderFormationMotion } from "./IAutoMovieRenderFormationMotion";

/** A compiled population with its models and cues. All objects are borrowed. */
export interface IAutoMovieRenderBuildPopulationProps {
  /** The population to draw. */
  population: IAutoMovieCompiledPopulation;

  /** The models of its prototypes, by the id of the runtime model. */
  models: ReadonlyMap<string, IAutoMovieModel>;

  /**
   * Compiled motions that the members repeat, by the id of the runtime model, such
   * as a lamp that sways or a figure that walks. A cue selects one by its name, and
   * without a cue the first is played. A model that is not listed stands at rest.
   */
  cycles?: ReadonlyMap<string, readonly IAutoMovieRenderFormationMotion[]>;

  /**
   * Objects that the host has already loaded, by the id of the runtime model.
   * When `cycles` names motions for the model, those periods are baked from the
   * loaded object's links while leaving the object at rest.
   */
  prototypeObjects?: ReadonlyMap<string, IAutoMovieRenderModelObject>;

  /**
   * The pixels of the textures that the models bind, as `resolve` of an
   * `AutoMovieRenderTextureCache` that was primed with them. Without it a cut-out
   * draws its whole card, and the object carries a fault.
   */
  resolveTexture?: AutoMovieRenderTextureResolver;

  /** Cues that move the population as a unit. */
  motions?: readonly IAutoMovieFormationMotion[];

  /**
   * Cues that move single members. The list is read when the population is built,
   * so build it again for another list.
   */
  slotMotions?: readonly IAutoMovieFormationSlotMotion[];

  /**
   * Slots that something may carry, such as the seats of a boat. `update` moves only
   * these by its `carried`. Without the list nothing carries a member.
   */
  riders?: readonly number[];

  /** The object of each hero, by the id of its node. */
  heroObjects?: ReadonlyMap<string, THREE.Object3D>;

  /** The object whose place decides whether a hero is in the picture. */
  heroVisualObjects?: ReadonlyMap<string, THREE.Object3D>;
}
