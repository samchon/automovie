import type * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";
import type { ITopologyInput } from "./ITopologyInput";

/** The pieces of one part read as one surface. */
export interface IJoinedTopology {
  /** Each piece's geometry and what of it the reading was taken from. */
  readonly pieces: readonly {
    readonly geometry: THREE.BufferGeometry;
    readonly input: ITopologyInput | null;
  }[];

  /** The surface of all pieces, or null when they draw no triangle. */
  readonly topology: ICollisionTopology | null;
}
