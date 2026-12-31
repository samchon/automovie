import type { IDirection } from "./IDirection";
import type { IGuideSite } from "./IGuideSite";

/** Worst paired radius discrepancy across all sections in one angular interval. */
export interface IGuideArc {
  start: IGuideSite;
  end: IGuideSite;
  miss: number;
  witness: IDirection;
}
