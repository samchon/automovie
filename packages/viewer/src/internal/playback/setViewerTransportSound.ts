import type { IViewerTransportState } from "./IViewerTransportState";
import { assertViewerTransport } from "./assertViewerTransport";
import { playViewerTransport } from "./playViewerTransport";
import { publishViewerTransport } from "./publishViewerTransport";
import { readViewerTransportClock } from "./readViewerTransportClock";
import { tickViewerTransport } from "./tickViewerTransport";

/**
 * Turn the sound on or off without moving the picture. A running clock keeps
 * running: it changes to the wall clock when its sound ends, and starts again
 * with the sound when it begins.
 */
export function setViewerTransportSound(
  state: IViewerTransportState,
  sound: boolean,
): void {
  assertViewerTransport(state);
  if (state.sound === sound) return;
  tickViewerTransport(state);
  state.sound = sound;
  const running: boolean = state.clock.transport.playing || state.starting;
  if (running && state.options.audio !== undefined) {
    if (sound || state.starting)
      void playViewerTransport(state).catch((): void => {});
    else {
      state.sounding = false;
      state.options.audio.pause();
      state.anchor = readViewerTransportClock(state);
    }
  }
  publishViewerTransport(state);
}
