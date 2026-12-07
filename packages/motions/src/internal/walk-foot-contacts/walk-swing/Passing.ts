import type { IAutoMovieVector3 } from "@automovie/interface";

import { type IWalkFootEnd } from "../IWalkFootEnd";

/** A swing's bow, from its ankles and the stance foot it passes. */
export type Passing = (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  stance: IWalkFootEnd,
) => IAutoMovieVector3 | undefined;
