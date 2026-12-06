import type * as THREE from "three";

import type { readShadowLightSource } from "./readShadowLightSource";

/** One shadow-casting light and the source its shadow profile reads. */
export interface IShadowTextureTargetRecord {
  /** The light's scene id. */
  id: string;

  /** The light. */
  light: THREE.Light;

  /** The light's shadow source. */
  source: NonNullable<ReturnType<typeof readShadowLightSource>>;
}
