import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { IAtOutcome } from "./IAtOutcome";

/**
 * One layer at one placed instant.
 */
export interface ILayerState {
  readonly seconds: number;
  readonly layerId: string;
  readonly localSeconds: number;
  /** Whether delivery requires the collision obligations of the layer. Absent, it does not. */
  readonly required?: boolean;
  readonly allowances: ReadonlyMap<string, readonly IAutoMovieSceneCollision.IAllowance[]>;
  readonly collected: AutoMovieRenderInspectionGeometry.IResult;
  readonly parts: ReadonlyMap<string, IAutoMovieSceneCollision.IPart>;
  readonly motion: ReadonlyMap<string, ICollisionMotionPose>;
  /** Parts whose live surface was read while the scene stood at this instant. */
  readonly posed: Set<string>;
  readonly geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
  /**
   * Non-clear outcomes keyed by `collisionPairKey` when this layer
   * was already settled with unbounded limits. Any pair absent from this map
   * was clear at this instant.
   */
  readonly settledOutcomes?: ReadonlyMap<string, IAtOutcome>;
}
