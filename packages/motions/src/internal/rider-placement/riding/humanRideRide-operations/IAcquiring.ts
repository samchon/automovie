import type { AutoMovieHumanSide } from "@automovie/interface";

import { preparePlaceRideFeetAcquire } from "../preparePlaceRideFeetAcquire";

/**
 * A placed foot's side with the reader of its acquisition of its surface.
 */
export interface IAcquiring {
  side: AutoMovieHumanSide;
  acquire: ReturnType<typeof preparePlaceRideFeetAcquire>;
}
