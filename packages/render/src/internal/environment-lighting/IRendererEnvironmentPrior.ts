import type * as THREE from "three";

/** The renderer settings an environment application restores. */
export interface IRendererEnvironmentPrior {
  /** The prior tone mapping. */
  toneMapping: THREE.ToneMapping;

  /** The prior tone mapping exposure. */
  exposure: number;

  /** Whether the shadow map was enabled. */
  shadows: boolean;

  /** The prior shadow map type. */
  shadowType: THREE.ShadowMapType;
}
