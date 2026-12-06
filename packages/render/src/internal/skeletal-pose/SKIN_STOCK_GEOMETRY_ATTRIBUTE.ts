import * as THREE from "three";

export const SKIN_STOCK_GEOMETRY_ATTRIBUTE: THREE.BufferGeometry["getAttribute"] =
  THREE.BufferGeometry.prototype.getAttribute;
