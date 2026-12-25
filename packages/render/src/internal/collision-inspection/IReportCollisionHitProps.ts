import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { IAtOutcome } from "../inspection-identity/IAtOutcome";
import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { IObserveSweptCollisionProps } from "./IObserveSweptCollisionProps";

/** One pair that meets at a placed instant, what its search gave, and where to say it. */
export interface IReportCollisionHitProps
  extends Pick<
    IObserveSweptCollisionProps,
    "key" | "report" | "findings" | "shotPath"
  > {
  /** The pair and its bounds or contact. */
  readonly hit: IAutoMovieSceneCollision.IFinding;
  /** What the search of the two surfaces gave. */
  readonly outcome: CollisionHitResolution;
  /** The clock of the placed frame. */
  readonly time: IAutoMovieInspectionDiagnostics.ITime;
  /** Seconds of the layer at that frame. */
  readonly localSeconds: number;
  /** Whether delivery requires the checks of the layer. */
  readonly required: boolean;
  /** The outcomes kept for the checks of the motion, by pair. */
  readonly settledOutcomes: Map<string, IAtOutcome> | undefined;
}
