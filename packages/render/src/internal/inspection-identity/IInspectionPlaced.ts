import type { IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

/**
 * A drawn mark with the object its frame belongs to, `null` for world space.
 */
export interface IInspectionPlaced {
  /**
   * The mark.
   */
  mark: IAutoMovieMark;

  /**
   * Its anchor.
   */
  anchor: THREE.Object3D | null;
}
