import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";

/** A pair of parts bisected in time, with the reader of their instant. */
export interface IBisectPair {
  id: string;
  a: string;
  b: string;
  at: (seconds: number) => ICollisionMotionInstant | "budget";
  exact: (state: ILayerState) => ILayerState | "budget" | undefined;
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  depth: number;
}
