import type { IClearanceEnd } from "./IClearanceEnd";

/** One pair over an open span, with its readings at both ends. */
export interface IClearanceOpen {
  /** Its place in the walk. */
  readonly index: number;
  readonly first: IClearanceEnd;
  readonly last: IClearanceEnd;
  /** Travel before the last subdivision below the opening resolution. */
  readonly previousTravel?: number;
}
