import type { at } from "./at";
import type { edge } from "./edge";

/** How a builder names the moments and statements that it states itself. */
export interface IOwnNames {
  /** One of its moments, or some seconds after it. */
  readonly at: typeof at;

  /** The begin or the end of one of its statements that lasts. */
  readonly edge: typeof edge;
}
