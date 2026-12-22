import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { IPersistentCollisionWorld } from "../collision-inspection/IPersistentCollisionWorld";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import type { ICollisionMotionInstant } from "../inspection-identity/ICollisionMotionInstant";
import type { IHeldMotionStart } from "../inspection-identity/IHeldMotionStart";

/**
 * Collision state that one film mount owns and passes to each inspection. It
 * holds version-validated rigid geometry readings, the persistent layered
 * broadphase world (`FIXED_SET` / `DYNAMIC_SET` + `OverlappingPairCache`),
 * fallback rigid-pair resolutions, the last settled snapshotted instant for
 * sequential motion reuse and the film frame that the viewer's latest motion
 * check began at.
 */
export interface IFilmProductionCollisionCache {
  readonly readings: ICollisionGeometryReadings;
  readonly pairCache: Map<string, IRigidPairCacheEntry>;
  readonly worlds: Map<string, IPersistentCollisionWorld>;
  previous?: {
    readonly name: string;
    readonly seconds: number;
    readonly mode: IAutoMovieRenderDrawScene.IPlacedSample["mode"];
    readonly fps: number;
    readonly root: THREE.Object3D;
    readonly geometry: Pick<
      IAutoMoviePreparePhysicalGeometry.IQueries,
      "contact"
    >;
    readonly instant: ICollisionMotionInstant;
  };
  start?: { readonly root: THREE.Object3D; readonly held: IHeldMotionStart };
}
