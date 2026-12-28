import type { ViewerClockChange } from "../playback/ViewerClockChange";
import { admitViewerClock } from "../playback/admitViewerClock";
import { clampViewerSecond } from "../playback/clampViewerSecond";
import { moveViewerClock } from "../playback/moveViewerClock";
import { snapshotViewerClockChange } from "../playback/snapshotViewerClockChange";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/**
 * Change the clock's interval, frame grid, rate or mode and keep playing. The
 * second shown stays, or moves to the nearest end of a new interval that does
 * not hold it.
 *
 * @param state The playhead.
 * @param change Fields to replace.
 * @throws {Error} When the interval leaves the subject or the film clock
 *   refuses the change; the playhead then stays as it was.
 */
export function setInspectorPlayhead(
  state: IInspectorPlayheadState,
  change: ViewerClockChange,
): void {
  const settings: ViewerClockChange = snapshotViewerClockChange(change);
  const { clock, durationSeconds }: IInspectorPlayheadState = state;
  if (
    settings.interval !== undefined &&
    durationSeconds > 0 &&
    (settings.interval[0] < 0 || settings.interval[1] > durationSeconds)
  )
    throw new Error(
      `Inspector interval must remain inside [0,${durationSeconds}]`,
    );
  clock.transport = admitViewerClock(clock, settings);
  const second: number = clampViewerSecond(
    clock.transport.interval,
    state.seconds,
  );
  if (settings.interval !== undefined && second !== state.seconds) {
    moveViewerClock(clock, second, true);
    state.seconds = second;
  }
  publishInspectorPlayhead(state);
}
