import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";

/**
 * This module's own tagged record on a drawn object.
 */
export type IRecord = ICollisionSourceInstances | ICollisionSourceCord;

interface ICollisionSourceInstances {
  kind: "instances";
  source: AutoMovieRenderCollisionSource.IInstances;
}

interface ICollisionSourceCord {
  kind: "cord";
  source: AutoMovieRenderCollisionSource.ICord;
}
