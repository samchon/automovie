import type { AutoMovieRenderCollisionSource } from "../../scene/AutoMovieRenderCollisionSource";

/** A collision source record for a cord's tube. */
export interface ICollisionSourceCord {
  kind: "cord";
  source: AutoMovieRenderCollisionSource.ICord;
}
