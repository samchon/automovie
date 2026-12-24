import type * as THREE from "three";

import type { IRigidPartRanges } from "./IRigidPartRanges";

/** Private identity for a managed rigid draw, independent of chunk and tier order. */
export interface IInstancePickSource {
  readonly root: THREE.Group;
  readonly geometry: THREE.BufferGeometry;
  readonly parts: IRigidPartRanges;
  /** The names of the members, where the layout states each place. */
  readonly explicit?: readonly string[];
  readonly tier: string;
  readonly runtimeModel: string;
  readonly prototype: string;
}
