/**
 * Records cooperative cancellation for one recovery call.
 *
 * The operation distinguishes a requested stop from a thrown caller probe.
 */
export interface IRecoveryCancellation {
  /** The caller's probe, or none when the caller cannot cancel. */
  readonly probe: (() => boolean) | undefined;

  /** Whether the latest poll asked to stop. */
  requested: boolean;

  /** Whether the probe is running, which stays set when it throws. */
  callback: boolean;
}
