import type { IFlightTouch } from "./IFlightTouch";

/**
 * What happened to a body between two of its movements.
 *
 * At a `touch` it bounces, stays, sticks or enters. An `exit` ends passage through a solid, a `departure` ends support and a
 * `release` names the tie whose force ceased. A touch can also coincide with a release.
 * Other unresolved or simultaneous changes are `open`.
 */
export type IFlightEvent =
  | { readonly type: "touch" | "exit"; readonly touch: IFlightTouch; readonly released?: readonly number[] }
  | { readonly type: "release"; readonly statement: number; readonly also?: readonly number[] }
  | { readonly type: "departure"; readonly solid: number }
  | { readonly type: "open" };
