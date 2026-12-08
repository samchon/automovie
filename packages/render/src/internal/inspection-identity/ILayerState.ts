import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";

import type { AutoMovieRenderInspectionGeometry } from "../../scene/AutoMovieRenderInspectionGeometry";
import type { ICollisionMotionPose } from "../collision-inspection/ICollisionMotionPose";
import type { IFindCollisionWitnessProps } from "../collision-inspection/IFindCollisionWitnessProps";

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
  readonly geometry: Pick<IAutoMoviePreparePhysicalGeometry.IQueries, "contact">;
}
