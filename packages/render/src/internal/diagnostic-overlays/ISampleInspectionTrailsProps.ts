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

  /** The second that the scene is placed at already, and its occurrence. */
  placed?: { readonly seconds: number; readonly scope: number | null };

  /** Moments of an earlier sampling of this scene, updated to this one. */
  kept?: IKeptTrailMoments;
}
