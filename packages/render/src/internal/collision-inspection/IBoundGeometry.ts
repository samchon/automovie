import * as THREE from "three";

import type { IReadTopology } from "./IReadTopology";
import { TOPOLOGY } from "./TOPOLOGY";

export interface IBoundGeometry extends THREE.BufferGeometry {
  readonly [TOPOLOGY]?: IReadTopology;
}
