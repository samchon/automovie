import type * as THREE from "three";

import type { IRigPlaces } from "./IRigPlaces";
import type { RIG_PLACES } from "./RIG_PLACES";

/** An object that may draw the body of a rig. */
export interface IRiggedObject extends THREE.Object3D {
  [RIG_PLACES]?: IRigPlaces;
}
