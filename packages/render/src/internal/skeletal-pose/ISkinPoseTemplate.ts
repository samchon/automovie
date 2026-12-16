import type * as THREE from "three";

import type { ISkinPoseSkin } from "./ISkinPoseSkin";

/** One lazy joint list for a prepared part or morph region. */
export interface ISkinPoseTemplate {
  readonly geometry: THREE.BufferGeometry;
  skinSnapshot?: ISkinPoseSkin;
}
