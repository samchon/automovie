import type {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieModel,
} from "@automovie/interface";

import type { AutoMovieRenderTextureResolver } from "../material/AutoMovieRenderTextureResolver";
import type { IAutoMovieRenderModelObject } from "../mesh/IAutoMovieRenderModelObject";
import type { IAutoMovieRenderFormationMotion } from "./IAutoMovieRenderFormationMotion";

/**
 * A compiled instance set and its prototype sources. Source objects remain
 * caller-owned; construction flattens rigid representations before making the
 * viewer's own chunk meshes, materials and per-frame accounting state.
 */
export interface IAutoMovieRenderBuildInstancedInstanceSetProps {
  /** Compact set whose chunks, variation and prototype LOD definitions are read. */
  instanceSet: IAutoMovieCompiledInstanceSet;

  /**
   * Compiled runtime models keyed by identity; a missing referenced LOD model
   * refuses before that prototype's representation is built.
   */
  models: ReadonlyMap<string, IAutoMovieModel>;

  /**
   * Compiled motions that the members repeat in their places, by the id of the runtime
   * model, such as a lamp that sways. The first of a model is played. A model that is not
   * listed stands at rest.
   */
  cycles?: ReadonlyMap<string, readonly IAutoMovieRenderFormationMotion[]>;

  /**
   * Already-loaded prototype objects keyed by runtime model id. Omission or a
   * missing entry builds that portable model instead. Objects are borrowed, and
   * flattening refuses unsupported skin, morph or multi-material meshes.
   */
  prototypeObjects?: ReadonlyMap<string, IAutoMovieRenderModelObject>;

  /**
   * The pixels of the textures a built model's materials bind, such as a leaf
   * card's cut-out image: an `AutoMovieRenderTextureCache`'s `resolve` after it
   * is primed with those bindings and the models' `images`. A model that binds a
   * texture is refused without it, rather than drawn untextured, since a cut-out
   * without its image draws its whole card.
   */
  resolveTexture?: AutoMovieRenderTextureResolver;
}
