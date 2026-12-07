import * as THREE from "three";

/** The shadow-map state a scene pass restores. */
export interface IRenderScenePassImplementationPriorShadows {
  enabled: boolean;
  type: THREE.ShadowMapType;
}
