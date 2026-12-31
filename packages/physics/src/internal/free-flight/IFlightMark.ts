import type { IFlightCase } from "./IFlightCase";
import type { IFlightEvent } from "./IFlightEvent";

/** Under what one movement of a walk goes, and what happened right before it. */
export interface IFlightMark extends Pick<IFlightCase, "outside" | "sway"> {
  /** Number of the solid that bears it, or -1. */
  readonly support: number;

  /** Number of the solid to which it sticks, or -1. */
  readonly ride: number;

  /** Numbers of the solids through which it goes. */
  readonly passed: readonly number[];

  /** Of these the one that holds it by its resistance, or -1. */
  readonly holder: number;

  /** `null` where it goes on as before. */
  readonly event: IFlightEvent | null;
}
