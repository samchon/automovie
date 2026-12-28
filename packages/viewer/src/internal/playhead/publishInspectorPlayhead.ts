import { publishViewerSnapshot } from "../playback/publishViewerSnapshot";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { describeInspectorPlayhead } from "./describeInspectorPlayhead";

/** Replace the snapshot and tell the listeners, when anything they read moved. */
export function publishInspectorPlayhead(state: IInspectorPlayheadState): void {
  publishViewerSnapshot(state, describeInspectorPlayhead(state), "playhead");
}
