import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";

/** A collision source record for a cord's tube. */
export interface ICollisionSourceCord {
  kind: "cord";
  source: AutoMovieRenderCollisionSource.ICord;
}
