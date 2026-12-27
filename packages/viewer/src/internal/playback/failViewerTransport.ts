import type { IViewerTransportState } from "./IViewerTransportState";
import { moveViewerClock } from "./moveViewerClock";
import { publishViewerTransport } from "./publishViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Stop on a refusal and keep the last displayed second, with the message for
 * the readers.
 *
 * @throws {AggregateError} The refusal and what the sound then refused, when it
 *   cannot be silenced either.
 */
export function failViewerTransport(
  state: IViewerTransportState,
  error: unknown,
): void {
  const refused: unknown[] = [error];
  try {
    stopViewerTransport(state);
  } catch (noise: unknown) {
    refused.push(noise);
  }
  moveViewerClock(state.clock, state.displayed.second, false);
  state.requested = state.displayed;
  state.error = refused
    .map((cause: unknown): string =>
      cause instanceof Error ? cause.message : String(cause),
    )
    .join("\n");
  publishViewerTransport(state);
  if (refused.length > 1) throw new AggregateError(refused, state.error);
}
