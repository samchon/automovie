import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";

/** Register a listener until the returned release is called. */
export function subscribeInspectorPlayhead(
  state: IInspectorPlayheadState,
  listener: () => void,
): (() => void) {
  state.listeners.add(listener);
  return (): void => {
    state.listeners.delete(listener);
  };
}
