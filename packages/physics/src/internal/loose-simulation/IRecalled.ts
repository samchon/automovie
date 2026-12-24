import type { ILooseLap } from "./ILooseLap";

/** What the step before keeps of places at which cords touch. */
export interface IRecalled {
  /** What was kept of a point or a piece on a piece. */
  readonly last: (a: number, b: number) => ILooseLap | null;

  /** Whether two pieces were let go. */
  readonly gone: (a: number, b: number) => boolean;
}
