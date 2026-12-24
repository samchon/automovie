import { createViewerClock } from "../playback/createViewerClock";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { describeInspectorPlayhead } from "./describeInspectorPlayhead";

/**
 * Start idle until a subject supplies its duration. The interval has no end
 * until then, so settings made before are already admitted.
 */
export function initializeInspectorPlayhead(): IInspectorPlayheadState {
  const state: Omit<IInspectorPlayheadState, "snapshot"> = {
    clock: createViewerClock([0, Number.MAX_VALUE], null),
    seconds: 0,
    durationSeconds: 0,
    listeners: new Set<() => void>(),
  };
  return { ...state, snapshot: describeInspectorPlayhead(state) };
}
