import type { IRecoveryCancellation } from "./IRecoveryCancellation";

/**
 * Polls the caller's cancellation probe once and records the answer.
 *
 * @param cancellation The operation's cancellation record.
 * @returns Whether the caller asked to stop.
 */
export function pollRecoveryCancellation(
  cancellation: IRecoveryCancellation,
): boolean {
  cancellation.callback = true;
  const requested: boolean = cancellation.probe?.() === true;
  cancellation.callback = false;
  cancellation.requested = requested;
  return requested;
}
