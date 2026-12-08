import type {
  AutoMovieHumanSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A foot that swings over its waypoints, between its contacts.
 */
export interface ISwinging {
  side: AutoMovieHumanSide;
  yaw: number;
  waypoints: readonly IAutoMovieVector3[];
  previous: ISupportContactPlaced;
  contact: ISupportContactPlaced;
}
