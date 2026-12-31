import type { IDirection } from "./IDirection";

/** One observed corner, or an inserted radial sample. */
export interface IRadialPoint extends IDirection {
  radiusMm: number;
}
