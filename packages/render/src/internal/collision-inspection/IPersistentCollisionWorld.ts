import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type * as THREE from "three";

import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";

/**
 * Persistent layered broadphase world owned by one mounted film production.
 *
 * Implements Bullet3's two-tree `btDbvtBroadphase` (`DYNAMIC_SET` vs
 * `FIXED_SET` with `OverlappingPairCache`, `d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvtBroadphase.h:62-92`, zlib)
 * and JoltPhysics' active-body layered query (`BroadPhaseQuadTree`,
 * `7f019b736a52`, `Jolt/Physics/Collision/BroadPhase/BroadPhaseQuadTree.cpp:563-600`,
 * MIT): static bodies reside in `fixedTree` and are never tested against each
 * other after initialization; only bodies whose transform, geometry, or pose
 * changed on the current frame update `dynamicTree` and query `fixedTree` and
 * `dynamicTree`.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the broadphase of two
 * trees
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the query of active
 * bodies alone
 */
export interface IPersistentCollisionWorld {
  readonly root: THREE.Object3D;
  readonly readings: ICollisionGeometryReadings;
  readonly nodes: readonly IPersistentSceneNode[];
  readonly proxies: readonly IPersistentBodyProxy[];
  /** Meshes of many parts, each with the parts it gives. */
  readonly batches: readonly IPersistentCollisionBatch[];
  readonly assemblies: readonly IPersistentAssemblyEntry[];
  readonly bodies: readonly string[];
  readonly owners: ReadonlyMap<string, ICollisionPartOwner>;
  exclusions: Map<string, Set<string>>;
  unboundedParts: string[];
  proxyParts: string[];
  internalGroups: IAutoMovieSceneCollision.IGroup[];
  readonly dynamicTree: IDynamicAabbTree;
  readonly fixedTree: IDynamicAabbTree;
  readonly pairCache: Map<string, IPersistentBroadphasePair>;
  readonly queryStack: IDynamicAabbNode[];
  readonly dirtyProxies: number[];
  readonly dirtyPairs: Set<IPersistentBroadphasePair>;
}
