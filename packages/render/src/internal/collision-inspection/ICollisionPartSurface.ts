import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";
import type * as THREE from "three";

import type { CollisionSurfaceRead } from "./CollisionSurfaceRead";
import type { ICrossingRead } from "./ICrossingRead";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";

/**
 * A lazily posed surface and the part of it a collision part owns.
 */
export interface ICollisionPartSurface {
  /**
   * The posed surface, an unsupported surface, or exhausted work when its
   * vertices exceed the remaining allowance.
   */
  read(): CollisionSurfaceRead;

  /**
   * Whether a world point of the surface belongs to this part. Omitted for a
   * whole surface.
   */
  owns?: (point: THREE.Vector3) => boolean;

  /**
   * True when `read` poses the surface from the placement taken at
   * collection (a rigid mesh's world matrix), so a read after the scene has
   * been placed at another instant reads the collected one. Absent, `read`
   * reads the live scene, which must stand at the collected instant.
   */
  snapshot?: true;

  /** Vertices that the first `read` of a live surface poses. */
  readonly vertices?: number;

  /** Immutable rigid snapshot attached when `read` comes from one rigid placement. */
  readonly rigidSnapshot?: IRigidSurfaceSnapshot;

  /** The drawn mesh or batch of a rigid surface, for whoever knows what moves it between two instants. */
  readonly drawn?: THREE.Object3D;

  /** Which instance of the batch `drawn` it is: the slot of its generator, else its index. */
  readonly slot?: number;

  /**
   * Charges the vertices of a rigid surface once, whether `read` or a judged pair poses them.
   * False when they exceed the remaining allowance. Absent, `read` charges them.
   */
  readonly admit?: () => boolean;

  /** The surface of a rigid part as physics takes it, kept by `placeRigidSurface`. */
  placed?: AutoMoviePhysicsSurfaceCrossing.ISurface;

  /** The surface as physics judges it, kept by `readCrossingSurface` from the first pair on. */
  crossing?: ICrossingRead;
}
