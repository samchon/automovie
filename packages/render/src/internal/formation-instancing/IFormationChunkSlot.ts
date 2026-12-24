import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMovieFormationSlot } from "@automovie/interface";

/** An anonymous member and its fixed reform endpoints. */
export interface IFormationChunkSlot
  extends Pick<IAutoMovieFormationSlot, "slot" | "position" | "motionPhase"> {
  /** Its designed point under an arrangement, at rest without one. */
  positionAt: ReturnType<AutoMovieGeometryPopulationFormation.IFormationSlots["prepareMember"]>;
}
