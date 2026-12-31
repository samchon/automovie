import type { ILooseClose } from "./ILooseClose";
import type { ILooseWatch } from "./ILooseWatch";

/** Streaming collector for the first-step close contact filter during `searchMeshes`. */
export interface ICloseCollector {
  readonly close: readonly ILooseClose[];
  /** Start recording distance rejections for a reusable search of this pose. */
  record(places: Float64Array): ILooseWatch["apart"];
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
