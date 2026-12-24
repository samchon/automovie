import type { IAutoMovieSceneShadows } from "@automovie/interface";
import type * as THREE from "three";

import { SHADOW_TYPES } from "./SHADOW_TYPES";
import { installSoftShadows } from "./installSoftShadows";

/** The renderer shadow map type that draws one scene shadow filter. */
export function rendererShadowType(
  type: IAutoMovieSceneShadows["type"],
): THREE.ShadowMapType {
  if (type === "soft") installSoftShadows();
  return SHADOW_TYPES[type];
}
