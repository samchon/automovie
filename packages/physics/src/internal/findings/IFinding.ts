import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

/** What is wrong with an answer, told beside it. */
export type IFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
