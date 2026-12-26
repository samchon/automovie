import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import type { IViewerTransportState } from "./IViewerTransportState";
import { describeViewerTransport } from "./describeViewerTransport";

/** Replace the snapshot and tell the listeners, when anything they read moved. */
export function publishViewerTransport(state: IViewerTransportState): void {
  const last: AutoMovieViewerTransport.ISnapshot = state.snapshot;
  const next: AutoMovieViewerTransport.ISnapshot =
    describeViewerTransport(state);
  if (
    (Object.keys(next) as (keyof AutoMovieViewerTransport.ISnapshot)[]).every(
      (key: keyof AutoMovieViewerTransport.ISnapshot): boolean =>
        next[key] === last[key],
    )
  )
    return;
  state.snapshot = next;
  const failures: unknown[] = [];
  for (const listener of [...state.listeners]) {
    try {
      listener();
    } catch (error: unknown) {
      failures.push(error);
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(
      failures,
      `${failures.length} transport snapshot listeners threw.`,
    );
}
