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
  /** Read the pair's live surfaces while the scene stands at the state. */
  pose: (state: ILayerState) => void;
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  /** Halvings of a span whose parts are not proven apart at its ends. */
  depth: number;
}
