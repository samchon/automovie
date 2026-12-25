import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";

/** A jointed body declared on a model root, by the entity path of the root. */
export interface ICollisionSceneDeclaration {
  readonly path: string;
  readonly jointed: AutoMovieRenderCollisionSource.IJointedBody;
}
