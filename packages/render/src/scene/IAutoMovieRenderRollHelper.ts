import type { IAutoMovieSkinRollHelper } from "@automovie/interface";
import type * as THREE from "three";

/** Built `three.js` helper bone and its VRM-style roll constraint specification. */
export interface IAutoMovieRenderRollHelper {
  /** Scene graph bone node parented under `helper.parent`. */
  bone: THREE.Object3D;

  /** Roll constraint specification evaluated on each pose update. */
  helper: IAutoMovieSkinRollHelper;
}
