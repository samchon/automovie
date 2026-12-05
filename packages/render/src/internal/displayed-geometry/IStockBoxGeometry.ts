import * as THREE from "three";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { STOCK_BOX } from "./STOCK_BOX";
import type { IStockBoxSlot } from "./IStockBoxSlot";

export interface IStockBoxGeometry extends THREE.BufferGeometry {
  readonly [STOCK_BOX]?: IStockBoxSlot;
}
