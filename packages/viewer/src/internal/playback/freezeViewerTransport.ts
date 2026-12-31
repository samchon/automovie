import type { IViewerTransportHold } from "./IViewerTransportHold";
import type { IViewerTransportState } from "./IViewerTransportState";
import { assertViewerTransport } from "./assertViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { stopViewerTransport } from "./stopViewerTransport";

/**
 * Hold the clock until the returned release is called. Freezes nest: the clock
 * stands from the first freeze to the last release, and the held time is never
 * played.
 *
 * @param state The transport.
 * @returns A once-only release. The clock resumes when it played before, or
 *   was started meanwhile, and every release passed true.
 */
export function freezeViewerTransport(
  state: IViewerTransportState,
): (resume: boolean) => void {
  assertViewerTransport(state);
  const playing: boolean = state.clock.transport.playing || state.starting;
  // A sound that cannot be silenced gives no release, so nothing is held before.
  stopViewerTransport(state);
  state.held ??= {
    count: 0,
    playing,
    resume: true,
  };
  const held: IViewerTransportHold = state.held;
  ++held.count;
  publishViewerTransport(state);
  let released: boolean = false;
  return (resume: boolean): void => {
    if (released) return;
    released = true;
    held.resume &&= resume;
    if (--held.count > 0 || state.disposed) return;
    state.held = null;
    if (held.resume && held.playing)
      void playViewerTransport(state).catch((): void => {});
  };
}
