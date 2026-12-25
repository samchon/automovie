import type { IAutoMovieSceneCollision } from "@automovie/interface";

import type { CollisionHitResolution } from "./CollisionHitResolution";
import type { ICollisionTopology } from "./ICollisionTopology";
import type { IContactScope } from "./IContactScope";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";

/**
 * One active overlapping broadphase pair stored in the persistent
 * `OverlappingPairCache` (`btHashedOverlappingPairCache`, Bullet3
 * `d3afe76132fc`, zlib license).
 *
 * Retains the last resolved narrowphase outcome and, for closed rigid mesh
 * pairs proven strictly separated, the relative rigid transform and certified
 * metric clearance so co-moving rigid pairs skip redundant vertex posing and
 * triangle traversal.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the kept pairs
 */
export interface IPersistentBroadphasePair {
  readonly key: string;
  readonly first: IPersistentBodyProxy;
  readonly second: IPersistentBodyProxy;
  dirty: boolean;
  /** Active joint scopes and depths used to grade a cached surface witness. */
  scopes?: readonly IContactScope[];
  hit: IAutoMovieSceneCollision.IFinding | null;
  unavailable: boolean;
  outcome: CollisionHitResolution | null;
  give: number;
  topologyA: ICollisionTopology | null;
  topologyB: ICollisionTopology | null;
  relElements: Float64Array | null;
  /** Dot products of the first world transform's columns: xx, yy, zz, xy, xz, yz. */
  readonly metricA: Float64Array;
  /** Distance in metres proven between the surfaces at `relElements`. */
  certifiedGap: number;
}
