import type { IAutoMovieSkinRig } from "@automovie/interface";
import type * as THREE from "three";

/**
 * The rig-side inputs one instance's rest-shape update needs: its live bones
 * and skin skeletons, the rig they were built from, and the entry that hands
 * the pose writer another one (#5154).
 */
export interface IPreparedShapeRig {
  /** The rig that the instance was built from. */
  readonly rig: IAutoMovieSkinRig;

  /** The instance's live bones by the id of their link. */
  readonly bones: ReadonlyMap<string, THREE.Bone>;

  /**
   * The skin skeletons whose inverse binds follow the rest of the links. Part
   * skins bind explicit inverse binds that no link moves, so they are
   * never among these.
   */
  readonly skeletons: readonly THREE.Skeleton[];

  /** Let the instance be posed by the rig of another shape from now on. */
  rebind(rig: IAutoMovieSkinRig): void;
}
