import type {
  AutoMovieEngineConvexFracture,
  AutoMovieEngineMotionBallistic,
  IAutoMovieEngineMotionPlan,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Prepared closed-form trajectory of one wall shard after fracture. */
export interface IPreparedWallShard {
  /** Convex shard mesh and site ordinal. */
  readonly shard: AutoMovieEngineConvexFracture.IShard;

  /** Captured attitude at fracture, held throughout flight and slide. */
  readonly rotation: IAutoMovieRigidTransform["rotation"];

  /** Ballistic flight leg before landing, or null if the shard starts on the floor. */
  readonly flight: AutoMovieEngineMotionBallistic.IFlightLeg | null;

  /** Exact film second of first floor contact. */
  readonly landTime: number;

  /** Post-landing floor slide plan, or null when resting immediately. */
  readonly slide: IAutoMovieEngineMotionPlan | null;

  /** Final settled world frame after landing and slide. */
  readonly settledFrame: IAutoMovieRigidTransform;
}
