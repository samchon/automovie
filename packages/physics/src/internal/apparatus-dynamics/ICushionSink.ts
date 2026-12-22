/** A body sinking into a mat that keeps it, read by seconds since touchdown. */
export interface ICushionSink {
  /** The greatest depth it reaches, metres. */
  readonly deepest: number;

  /** The depth at which the mat carries its weight, metres. */
  readonly rest: number;

  /** Depth in metres and sinking speed in m/s. */
  at(second: number): { readonly depth: number; readonly speed: number };

  /** Seconds that the level velocity has carried the body, and the share of it left. */
  drift(second: number): { readonly seconds: number; readonly share: number };
}
