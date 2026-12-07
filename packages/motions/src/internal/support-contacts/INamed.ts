import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISupportContactPlaced } from "./ISupportContactPlaced";

export interface INamed {
  contact: ISupportContactPlaced;
  at: IAutoMovieVector3;
  ground: boolean;
}
