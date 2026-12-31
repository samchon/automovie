import type { ILayerState } from "./ILayerState";

/**
 * Gives the greatest metres between a point of a part and the straight line between its places
 * at two instants, at the same share of the time. `Infinity` where nothing is known.
 */
export type StrayingReader = (
  first: ILayerState,
  last: ILayerState,
  id: string,
) => number;
