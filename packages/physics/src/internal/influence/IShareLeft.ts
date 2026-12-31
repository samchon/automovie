import type { ISoakGap } from "./ISoakGap";

/** What the fluids that fill their places before another one leave it of a solid, over a time. */
export interface IShareLeft extends Pick<ISoakGap, "greatest" | "change"> {
  /** Least share in either state. 1 where none of them can touch the solid. */
  readonly least: number;
}
