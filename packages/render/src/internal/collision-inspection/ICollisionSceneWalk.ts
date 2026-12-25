import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { ICollisionSceneAssembly } from "./ICollisionSceneAssembly";
import type { ICollisionSceneDeclaration } from "./ICollisionSceneDeclaration";
import type { ICollisionSceneMesh } from "./ICollisionSceneMesh";

/** What one walk over a placed scene finds for collision, in drawing order. */
export interface ICollisionSceneWalk {
  /** The parts that the scene's owner gives in place of whole subtrees. */
  readonly parts: readonly IAutoMovieSceneCollision.IPart[];
  readonly meshes: readonly ICollisionSceneMesh[];
  readonly declarations: readonly ICollisionSceneDeclaration[];
  readonly assemblies: readonly ICollisionSceneAssembly[];
}
