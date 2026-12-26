import type { ILooseClose } from "./ILooseClose";

/** Streaming collector for the first-step close contact filter during `searchMeshes`. */
export interface ICloseCollector {
  readonly close: readonly ILooseClose[];
  addCorner(
    point: number,
    facet: number,
    distSq: number,
    weights: ArrayLike<number>,
  ): void;
  addEdge(
    edge: number,
    other: number,
    distSq: number,
    weights: ArrayLike<number>,
  ): void;
}
