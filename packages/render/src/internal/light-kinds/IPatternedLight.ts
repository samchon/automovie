import type * as THREE from "three";

import type { ILightPatternSpec } from "./ILightPatternSpec";

/** A light of a scene with the pattern that it shines by. */
export interface IPatternedLight {
  light: THREE.PointLight | THREE.SpotLight;
  spec: ILightPatternSpec;
}
