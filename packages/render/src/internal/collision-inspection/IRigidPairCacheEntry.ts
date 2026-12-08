import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { ICollisionTopology } from "./ICollisionTopology";

/**
 * Cached narrowphase resolution for an unchanged rigid pair across frames,
 * following JoltPhysics `BroadPhaseLayer` (`7f019b7`, MIT) and MuJoCo
 * `filterBodyPair` (`da8449a1`, Apache-2.0) static/sleeping pair reuse.
 */
export interface IRigidPairCacheEntry {
  readonly topologyA: ICollisionTopology;
  readonly topologyB: ICollisionTopology;
  readonly worldA: readonly number[];
  readonly worldB: readonly number[];
  readonly give: number;
  readonly status: IAutoMovieSceneCollision.IFinding["status"];
  readonly basis: IAutoMovieSceneCollision.IFinding["basis"];
  readonly separation: number | null;
  readonly outcome: CollisionHitResolution;
}
