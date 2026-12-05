import * as THREE from "three";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import type { IStockBoxGeometry } from "./IStockBoxGeometry";
import type { IStockBoxReading } from "./IStockBoxReading";
import { readStockDisplayedBox } from "./readStockDisplayedBox";
import { readDisplayedBox } from "./readDisplayedBox";

/** Read the local box proof without preparing its drawn topology. */
export function readRigidDisplayedBox(geometry: IStockBoxGeometry): THREE.Box3 | null {
  const stock: IStockBoxReading | undefined = readStockDisplayedBox(geometry);
  return stock === undefined ? readDisplayedBox(geometry) : stock.localBox;
}
