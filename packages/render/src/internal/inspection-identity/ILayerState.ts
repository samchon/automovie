import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { IFindCollisionWitnessProps } from "../collision-inspection/IFindCollisionWitnessProps";
import type { IAtOutcome } from "./IAtOutcome";

/**
 * One layer at one placed instant.
 */
export interface ILayerState {
  readonly seconds: number;
  readonly layerId: string;
  readonly localSeconds: number;
  readonly allowances: readonly IAutoMovieSceneCollision.IAllowance[] | undefined;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>;
  readonly motion: ReadonlyMap<string, ICollisionMotionPose>;
  readonly solidOf: IFindCollisionWitnessProps["solidOf"];
  /** Parts whose live surface was read while the scene stood at this instant. */
  readonly posed: Set<string>;
  readonly geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
  /**
   * Non-clear outcomes keyed by `${min(a,b)}\u0000${max(a,b)}` when this layer
   * was already settled with unbounded limits. Any pair absent from this map
   * was clear at this instant.
   */
  readonly settledOutcomes?: ReadonlyMap<string, IAtOutcome>;
}
