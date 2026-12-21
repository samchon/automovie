import type { IAutoMovieCompilerUndecided } from "@automovie/interface";

/** Single candidate CCD query evaluated against a shrinking upper time bound `tmax`. */
export type CollisionFreeCandidateOutcome =
  | { readonly status: "clear" }
  | { readonly status: "hit"; readonly toi: number }
  | { readonly status: "undecided"; readonly verdict: IAutoMovieCompilerUndecided };
