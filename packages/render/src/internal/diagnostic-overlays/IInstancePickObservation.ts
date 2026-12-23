import type * as THREE from "three";

import type { IInstancePickSource } from "../formation-instancing/IInstancePickSource";

/** Identity and live placement borrowed for the duration of one hit callback. */
export interface IInstancePickObservation {
  readonly source: IInstancePickSource;
  readonly mesh: THREE.InstancedMesh;
  readonly index: number;
  /** The copy as its owner names it: a generator's slot or a member id. */
  readonly member: number | string;
  readonly start: number;
  readonly world: THREE.Matrix4;
}
