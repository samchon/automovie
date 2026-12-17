import type { AutoMovieHumanSide } from "@automovie/interface";

import type { WalkSolve } from "./WalkSolve";

export type PrepareWalkSolve = (
  legs: readonly AutoMovieHumanSide[],
) => WalkSolve;
