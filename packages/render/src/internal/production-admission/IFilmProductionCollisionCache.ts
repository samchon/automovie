import type {
  IAutoMoviePreparePhysicalGeometry,
  IAutoMovieSceneCollision,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { IPersistentCollisionWorld } from "../collision-inspection/IPersistentCollisionWorld";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import type { ICollisionMotionInstant } from "../inspection-identity/ICollisionMotionInstant";
import type { IHeldMotionStart } from "../inspection-identity/IHeldMotionStart";
import type { ICameraReading } from "./ICameraReading";
import type { IInspectionCosts } from "./IInspectionCosts";

/**
 * Collision state that one film mount owns and passes to each inspection. It
 * holds version-validated rigid geometry readings, the persistent layered
 * broadphase world (`FIXED_SET` / `DYNAMIC_SET` + `OverlappingPairCache`),
 * fallback rigid-pair resolutions, the last settled snapshotted instant for
 * sequential motion reuse, the film frame that the viewer's latest motion
 * check began at and what the viewer's checks cost on this machine.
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
  /** The latest drawn instant that a motion check read, whatever it holds. */
  poses?: ICollisionMotionInstant;
  /** The film second of the preceding inspection. */
  seconds?: number;
  readonly costs: IInspectionCosts;
  /** The parts of each layer at the preceding inspection. */
  drawn?: ReadonlyMap<string, readonly IAutoMovieSceneCollision.IPart[]>;
  /** The camera checks of the instant that stands still. */
  camera?: ICameraReading;
  start?: { readonly root: THREE.Object3D; readonly held: IHeldMotionStart };
}
