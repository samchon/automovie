import type { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";

/** The record of a drawn surface that round solids enclose. */
export interface ICollisionSourceCapsules {
  kind: "capsules";
  source: AutoMovieRenderCollisionSource.ICapsules;
}
