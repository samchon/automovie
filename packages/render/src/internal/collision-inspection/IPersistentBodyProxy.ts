import type { AutoMovieGeometryPhysics } from "@automovie/geometry";
import type { IAutoMovieSceneCollision, IAutoMovieSubjectBox } from "@automovie/interface";
import type * as THREE from "three";

import type { IRigidGeometry } from "../displayed-geometry/IRigidGeometry";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IPersistentBroadphasePair } from "./IPersistentBroadphasePair";
import type { IPersistentCollisionBatch } from "./IPersistentCollisionBatch";

/** One collected part as the world keeps it from frame to frame. */
export interface IPersistentBodyProxy {
  readonly index: number;
  readonly mesh: THREE.Mesh;
  readonly id: string;
  /** Whether joints or morph targets move the vertices, so a pose is compared. */
  isPosed: boolean;
  /** The joints and morph weights a pose was last placed with (`renewSkinPlacement`). */
  readonly skinKey: number[];
  /** The mesh of many parts that gives this one, absent for a mesh of its own. */
  readonly batch: IPersistentCollisionBatch | undefined;
  group: IAutoMovieSceneCollision.IGroup | undefined;
  groupKey: string;
  excludedIndices: Set<number>;
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  /**
   * Why `explainUnreadMesh` left the mesh out when it was last placed. Its
   * inputs are material and mesh fields three.js does not version, so every
   * synchronization reads it again.
   */
  unread: string | undefined;
  rigid: IRigidGeometry | undefined;
  readonly worldElements: Float64Array;
  part: IAutoMovieSceneCollision.IPart;
  surface: ICollisionPartSurface | undefined;
  reason: string | undefined;
  /** Padded least and greatest corner in the world, stated while `bounded`. */
  readonly bounds: Float64Array;
  /** Replaced with the part. Motion reads the unpadded box at this placement. */
  shapeBounds?: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeBounds>;
  placedBox?: IAutoMovieSubjectBox;
  /** Whether it has bounds, and so stands in the tree. */
  bounded: boolean;
  /** The pairs that it is part of, by the index of the other proxy. */
  readonly pairs: Map<number, IPersistentBroadphasePair>;
}
