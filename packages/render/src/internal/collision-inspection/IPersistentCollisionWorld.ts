import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type { AutoMoviePhysicsBoxTree } from "@automovie/physics";
import type * as THREE from "three";

import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
import type { ICollectedCollisionParts } from "./ICollectedCollisionParts";
import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { IContactScope } from "./IContactScope";
import type { IPersistentAssemblyEntry } from "./IPersistentAssemblyEntry";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";
import type { IPersistentSceneNode } from "./IPersistentSceneNode";

/**
 * The parts of a scene and the pairs whose bounds meet, kept from frame to frame by one
 * mounted film production.
 *
 * Only a part whose placement, geometry or pose changed is placed anew and looks for its
 * partners, so two parts at rest are compared once.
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
  /** The bounds of the bounded proxies, by their index. */
  readonly tree: AutoMoviePhysicsBoxTree.ITree;
  readonly pairCache: Map<string, IPersistentBroadphasePair>;
  readonly dirtyProxies: number[];
  readonly dirtyPairs: Set<IPersistentBroadphasePair>;
  /** Snapshot lent to every observation until a part changes. */
  collected?: ICollectedCollisionParts;
  /** Pairs whose last judgment requires a finding or a coverage row. */
  readonly reported: Set<IPersistentBroadphasePair>;
  /** Active joint scopes and tightest whole-part depth at the previous sample. */
  windows: ReadonlyMap<string, readonly IContactScope[]>;
}
