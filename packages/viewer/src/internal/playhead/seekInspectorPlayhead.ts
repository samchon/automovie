import { clampViewerSecond } from "../playback/clampViewerSecond";
import { moveViewerClock } from "../playback/moveViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/**
 * Show the subject's second nearest to the wanted one and keep playing from
 * it. While playing, the second stays inside the played interval.
 */
export function seekInspectorPlayhead(
  state: IInspectorPlayheadState,
  seconds: number,
): void {
  const { clock }: IInspectorPlayheadState = state;
  const second: number = clampViewerSecond(
    clock.transport.playing
      ? clock.transport.interval
      : [0, state.durationSeconds],
    seconds,
  );
  if (second === state.seconds) return;
  moveViewerClock(clock, second, true);
  state.seconds = second;
  publishInspectorPlayhead(state);
}
