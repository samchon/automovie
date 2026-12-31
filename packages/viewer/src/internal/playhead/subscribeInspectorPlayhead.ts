import { subscribeListener } from "../subscription/subscribeListener";
import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";

/** Subscribe to inspector playhead changes and return the unsubscribe callback. */
export function subscribeInspectorPlayhead(
  state: IInspectorPlayheadState,
  listener: () => void,
): () => void {
  return subscribeListener(state, listener);
}
