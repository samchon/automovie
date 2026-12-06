import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Stop without moving the displayed second. */
export function pauseInspectorPlayhead(
  state: IInspectorPlayheadState,
): void {
  changeInspectorPlayhead(state, { playing: false });
}
