import type * as THREE from "three";

import type { ISkinRest } from "../scene-assembly/ISkinRest";
import type { ISkinInfluences } from "./ISkinInfluences";

/**
 * The influences a cached pose blends, with the attributes, the texture and
 * the versions they were read from.
 */
export interface ISkinPoseSkin extends ISkinInfluences {
  /** The joint index attribute. */
  readonly skinIndex: THREE.BufferAttribute;

  /** Its version when read. */
  readonly skinIndexVersion: number;

  /** The joint weight attribute. */
  readonly skinWeight: THREE.BufferAttribute;

  /** Its version when read. */
  readonly skinWeightVersion: number;

  /** The influences beyond the attributes, if there are any. */
  readonly rest: ISkinRest | undefined;

  /** The version of their texture when read, or -1 when absent. */
  readonly restVersion: number;
}
