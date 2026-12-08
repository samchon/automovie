import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { ICollisionGeometryReadings } from "../collision-inspection/ICollisionGeometryReadings";
import type { IRigidPairCacheEntry } from "../collision-inspection/IRigidPairCacheEntry";
import type { ICollisionMotionInstant } from "../inspection-identity/ICollisionMotionInstant";

/**
 * Per-production collision cache holding version-validated rigid geometry
 * readings, unchanged rigid-pair resolutions and the last settled snapshotted
 * instant for sequential motion reuse.
 */
export interface IFilmProductionCollisionCache {
  readonly readings: ICollisionGeometryReadings;
  readonly pairCache: Map<string, IRigidPairCacheEntry>;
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
}
