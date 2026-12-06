import type { IViewerTransportState } from "./IViewerTransportState";
import type { IViewerTransportView } from "./IViewerTransportView";
import { pauseViewerTransport } from "./pauseViewerTransport";
import { playViewerTransport } from "./playViewerTransport";

/** Return a once-only release for the previous playback state. */
export function freezeViewerTransport(
  state: IViewerTransportState,
  transport: IViewerTransportView,
): (resume: boolean) => void {
  const playing: boolean = transport.playing;
  pauseViewerTransport(state, transport);
  let released: boolean = false;
  return (resume: boolean): void => {
    if (released) return;
    released = true;
    if (resume && playing)
      void playViewerTransport(state, transport).catch((): void => {});
  };
}
