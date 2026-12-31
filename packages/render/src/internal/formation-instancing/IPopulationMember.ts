import type { AutoMovieGeometryPopulationFormation } from "@automovie/geometry";
import type { IAutoMoviePopulationSlot } from "@automovie/interface";

/** One drawn member of a batch, at the index of its instance. */
export interface IPopulationMember {
  /** The member as its population regenerates it, at rest. */
  readonly slot: IAutoMoviePopulationSlot;

  /** Its designed point and lean in the world under an arrangement, or at rest. */
  readonly place: AutoMovieGeometryPopulationFormation.IFormationMemberReader;

  /**
   * Where it stands under the last written arrangement. Kept up for the members
   * with cues of their own, which are written after the others.
   */
  standing: AutoMovieGeometryPopulationFormation.IFormationMemberStand;
}
