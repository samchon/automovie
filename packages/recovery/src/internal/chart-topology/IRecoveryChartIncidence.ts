import type { IAutoMovieRecoveryDirectedEdgeIncidence } from "../contracts";

/** Directed edges and per-vertex links of a registered chart. */
export interface IRecoveryChartIncidence {
  edges: Map<number, IAutoMovieRecoveryDirectedEdgeIncidence[]>;
  links: Map<number, Set<number>>[];
}
