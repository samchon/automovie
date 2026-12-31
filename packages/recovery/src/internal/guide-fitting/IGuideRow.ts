import type { IRadialPoint } from "./IRadialPoint";

/** One observation normalized to increasing angle without a repeated endpoint. */
export interface IGuideRow {
  stationMm: number;
  points: IRadialPoint[];
  clockwise: boolean;
}
