import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMoviePopulationSlot } from "@automovie/interface";

/** One drawn member of a batch, at the index of its instance. */
export interface IPopulationMember {
  /** The member as its population regenerates it, at rest. */
  readonly slot: IAutoMoviePopulationSlot;

  /** Its designed point in the world under an arrangement, or at rest. */
  readonly positionAt: ReturnType<
    AutoMovieGeometryPopulationFormation.IFormationSlots["prepareMember"]
  >;
}
