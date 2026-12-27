import type { AutoMoviePhysicsSurfaceCrossing } from "../../services/AutoMoviePhysicsSurfaceCrossing";
import type { ICrossingSlot } from "./ICrossingSlot";

/** A placed shape with its slot. `placeCrossingShape` makes every surface there is. */
export interface ICrossingSurface extends AutoMoviePhysicsSurfaceCrossing.ISurface {
  /** The surface at its place, whose vertices are carried there when a pair first asks. */
  readonly slot: ICrossingSlot;
}
