import type { IPrimaryFailure } from "./IPrimaryFailure";

/** One scene mode restoration that the retirement guard runs and records. */
export interface IGuardRenderModeRetirementAttempt {
  /** Restore the mode's owned material swaps and created materials. */
  run: () => void;
  /**
   * The failure that started the retirement, reported before cleanup
   * failures; the guard throws it after a successful restoration.
   */
  primary?: IPrimaryFailure;
}
