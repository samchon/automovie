import type { IClearanceEnd } from "./IClearanceEnd";

/** One pair over an open span, with its readings at both ends. */
export interface IClearanceOpen {
  /** Its place in the walk. */
  readonly index: number;
  readonly first: IClearanceEnd;
  readonly last: IClearanceEnd;
  /** Travel before the last subdivision below the requested time resolution. */
  readonly previousTravel?: number;

  /** A strict physical obstruction already proved before seeking a deeper witness. */
  obstruction?: { readonly ceiling: number; readonly ceilingExclusive?: true };
}
