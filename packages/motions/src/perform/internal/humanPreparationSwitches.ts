/*
 * Process-wide switches for the two preparation reuses, so a measurement can
 * attribute each benefit alone (#4292, #4293). Both are on by default. Each
 * still applies only to an input canTraceHumanPreparation admits, and turning
 * one off restores the original full computation of its stage.
 */
export const humanPreparationSwitches: humanPreparationSwitches.ISwitches = {
  reuse: true,
  trace: true,
};

export namespace humanPreparationSwitches {
  /* The two independent reuses. */
  export interface ISwitches {
    /* Share completed provisional values within one stable evaluation. */
    reuse: boolean;

    /* Reprepare only the performers a stop or flight change reaches. */
    trace: boolean;
  }
}
