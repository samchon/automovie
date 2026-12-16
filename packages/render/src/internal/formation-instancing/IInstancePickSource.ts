import type * as THREE from "three";

import type { IRigidPartRanges } from "./IRigidPartRanges";

/** Private identity for a managed rigid draw, independent of chunk and tier order. */
export interface IInstancePickSource {
  readonly root: THREE.Group;
  readonly geometry: THREE.BufferGeometry;
  readonly parts: IRigidPartRanges;
  /** Stable authored names for explicit instance sets only. */
  readonly explicit?: readonly string[];
  readonly tier: string;
  readonly runtimeModel: string;
  readonly prototype?: string;
}
