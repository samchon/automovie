import * as THREE from "three";

import type { IInspectionTrailRead } from "./IInspectionTrailRead";
import type { IKeptTrailMoments } from "./IKeptTrailMoments";

/**
 * What trail sampling reads: the scene, the patterns, the times and the seek.
 */
export interface ISampleInspectionTrailsProps {
  scene: THREE.Scene;
  patterns: readonly string[];
  times: readonly number[];
  seek: (seconds: number) => Promise<number | null>;
  current?: () => boolean;
  interrupted?: (before: number, after: number) => boolean;
  inspect?: (
    path: string,
    object: THREE.Object3D,
    origin: THREE.Vector3,
  ) => IInspectionTrailRead;

  /**
   * The second to place last, so that the scene stands at it afterwards. Its
   * scene also decides which paths are followed.
   */
  last?: number;

  /** Moments of an earlier sampling of this scene, updated to this one. */
  kept?: IKeptTrailMoments;
}
