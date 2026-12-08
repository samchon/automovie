import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";

/**
 * Cached collision reading for one unchanged rigid mesh under unbounded
 * surface admission (JoltPhysics `NON_MOVING` / Bullet3 `btDbvtBroadphase`
 * dirty-transform pattern).
 */
export interface ICachedRigidMesh {
  readonly geometry: THREE.BufferGeometry;
  readonly material: THREE.Material;
  readonly rigid: IRigidGeometry;
  readonly world: THREE.Matrix4;
  readonly id: string;
  readonly groupKind: IAutoMovieSceneCollision.IGroup["kind"] | undefined;
  readonly groupId: string | undefined;
  readonly region: string | undefined;
  readonly part: IAutoMovieSceneCollision.IPart;
  readonly surface: ICollisionPartSurface | undefined;
  readonly reason: string | undefined;
}
