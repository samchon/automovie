import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";

/** Start idle until a subject supplies its duration. */
export function initializeInspectorPlayhead(): IInspectorPlayheadState {
  return {
    snapshot: {
      seconds: 0,
      durationSeconds: 0,
      playing: false,
      rate: 1,
      jump: 0,
    },
    listeners: new Set<() => void>(),
  };
}
