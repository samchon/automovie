import type { IAutoMovieVector3 } from "@automovie/interface";

import { type ISupportContactPlaced } from "./ISupportContactPlaced";

/**
 * A key's level contact, where it is and the heading its first bearing there
 * solved, degrees.
 */
export interface ILevel {
  contact: ISupportContactPlaced;
  point: IAutoMovieVector3;
  heading: number;
}
