import type { IAutoMovieRenderDrawView } from "../../draw/IAutoMovieRenderDrawView";

/**
 * One station's view and the building that owes it.
 */
export interface IStationView {
  /**
   * The building whose space owes the station.
   */
  building: string;

  /**
   * The station's eye and target.
   */
  view: IAutoMovieRenderDrawView;
}
