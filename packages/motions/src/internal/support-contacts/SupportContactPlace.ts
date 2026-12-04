import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";

/*
 * A contact's place: a world point in metres, or null for an unnamed floor
 * place.
 */
export type SupportContactPlace = (
  contact: ISupportContactPlaced,
) => IAutoMovieVector3 | null;
