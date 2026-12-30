import type { IAutoMovieSceneCollision, IAutoMovieSubjectBox } from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { IAtOutcome } from "./IAtOutcome";

/**
 * Already-collected parts and settled static pair outcomes of one
 * layer evaluated under unbounded limits, reusable by same-frame and next-frame
 * motion observation.
 */
export interface IObserveLayerSettled {
  readonly layerId: string;
  readonly localSeconds: number;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly placedBoxes?: readonly (IAutoMovieSubjectBox | undefined)[];
  /** The exact local allowances for this placed sample. */
  readonly allowances?: readonly IAutoMovieSceneCollision.IAllowance[];
  /**
   * Non-clear outcomes keyed by `collisionPairKey`. Present only
   * when the layer's broadphase completed without exhausting its budget.
   */
  readonly settledOutcomes?: ReadonlyMap<string, IAtOutcome>;
}
