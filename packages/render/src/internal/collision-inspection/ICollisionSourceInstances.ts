import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";

/** A collision source record for an instanced batch. */
export interface ICollisionSourceInstances {
  kind: "instances";
  source: AutoMovieRenderCollisionSource.IInstances;
}
