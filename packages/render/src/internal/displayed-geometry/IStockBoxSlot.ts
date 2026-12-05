import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import type { IStockBoxReading } from "./IStockBoxReading";

export interface IStockBoxSlot {
  current?: IStockBoxReading;
}
