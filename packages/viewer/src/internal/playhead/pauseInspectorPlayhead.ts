import { closeViewerClock } from "../playback/closeViewerClock";
import { moveViewerClock } from "../playback/moveViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/** Stop on the second shown, so playback continues from the picture on screen. */
export function pauseInspectorPlayhead(state: IInspectorPlayheadState): void {
  const { clock }: IInspectorPlayheadState = state;
  if (clock.transport.playing) moveViewerClock(clock, state.seconds, false);
  clock.transport = { ...clock.transport, playing: false };
  closeViewerClock(clock);
  publishInspectorPlayhead(state);
}
