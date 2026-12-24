import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

/**
 * Supplied marks a picture draws, and the same marks grouped by the object
 * their frame belongs to, `null` for world space.
 */
export interface IInspectionChosen {
  /**
   * The marks drawn, in the order supplied.
   */
  marks: IAutoMovieMark[];

  /**
   * The same marks by anchor.
   */
  sets: Map<THREE.Object3D | null, IAutoMovieMark[]>;

  /**
   * The marks that no object of the scene carries, which are not drawn.
   */
  unplaced: IAutoMovieMark[];
}
