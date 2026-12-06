import type { ILayerState } from "./ILayerState";

/**
 * One placed instant: the collected parts and their memoized solids per layer.
 */
export interface ICollisionMotionInstant {
  readonly seconds: number;
  readonly layers: ReadonlyMap<string, ILayerState>;
}
