import type { IViewerClockStep } from "../playback/IViewerClockStep";
import { closeViewerClock } from "../playback/closeViewerClock";
import { readViewerClock } from "../playback/readViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { pauseInspectorPlayhead } from "./pauseInspectorPlayhead";
import { publishInspectorPlayhead } from "./publishInspectorPlayhead";

/** Show the second the clock reaches after some wall time. */
export function advanceInspectorPlayhead(
  state: IInspectorPlayheadState,
  wallSeconds: number,
): void {
  if (!Number.isFinite(wallSeconds) || wallSeconds < 0)
    throw new RangeError(
      `Wall seconds must be finite and non-negative, got ${wallSeconds}.`,
    );
  const { clock }: IInspectorPlayheadState = state;
  if (!clock.transport.playing || wallSeconds === 0) return;
  let step: IViewerClockStep;
  try {
    step = readViewerClock(clock, wallSeconds);
  } catch (error: unknown) {
    pauseInspectorPlayhead(state);
    throw error;
  }
  clock.transport = step.next;
  state.seconds = step.second;
  if (step.wrapped) ++clock.jump;
  if (!step.next.playing) closeViewerClock(clock);
  publishInspectorPlayhead(state);
}
