import * as THREE from "three";
import { TOPOLOGY } from "./TOPOLOGY";
import type { IReadTopology } from "./IReadTopology";

export interface IBoundGeometry extends THREE.BufferGeometry {
  readonly [TOPOLOGY]?: IReadTopology;
}
