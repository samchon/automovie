/**
 * The cancellation probe a recovery operation polls at its cooperative
 * checkpoints, with what its latest poll found.
 *
 * The operation owns this record for one call. Its `catch` reads `requested`
 * to report a thrown abort as cancelled, and `callback` to tell an error the
 * caller's own probe threw from a refusal of the input.
 */
export interface IRecoveryCancellation {
  /** The caller's probe, or none when the caller cannot cancel. */
  readonly probe: (() => boolean) | undefined;

  /** Whether the latest poll asked to stop. */
  requested: boolean;

  /** Whether the probe is running, which stays set when it throws. */
  callback: boolean;
}
