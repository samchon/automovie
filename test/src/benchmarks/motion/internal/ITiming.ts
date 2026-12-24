/** Elapsed and processor milliseconds of one stage. */
export interface ITiming {
  /** Milliseconds that passed. */
  readonly wallMs: number;

  /** Milliseconds of processor time, over all threads of the process. */
  readonly cpuMs: number;
}
