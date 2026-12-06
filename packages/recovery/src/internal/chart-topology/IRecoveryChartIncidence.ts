import type { IAutoMovieRecoveryDirectedEdgeIncidence } from "@automovie/interface";

/** Directed edges and per-vertex links of a registered chart. */
export interface IRecoveryChartIncidence {
  edges: Map<string, IAutoMovieRecoveryDirectedEdgeIncidence[]>;
  links: Map<number, Set<number>>[];
}
