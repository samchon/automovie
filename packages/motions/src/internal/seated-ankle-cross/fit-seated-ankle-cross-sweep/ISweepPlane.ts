import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";

export interface ISweepPlane {
  rotation: ISeatedAnkleCrossShape["pose"]["rotation"];
  fixedMaximum: number;
  fixedScale: number;
}
