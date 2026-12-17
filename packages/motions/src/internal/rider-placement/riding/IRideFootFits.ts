import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import type { IRideFootFit } from "./IRideFootFit";

/** Socket frames from the placement pass of one ride, for its settlement. */
export interface IRideFootFits {
  body: IAutoMovieMotionHumanBody;
  sockets: readonly AutoMovieHumanoidBone[];
  rows: (IRideFootFit | undefined)[];
}
