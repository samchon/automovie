import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Clamp the requested second and count a real jump. */
export function seekInspectorPlayhead(
  state: IInspectorPlayheadState,
  seconds: number,
): void {
  const clamped: number = Math.min(
    Math.max(seconds, 0),
    state.snapshot.durationSeconds,
  );
  if (clamped !== state.snapshot.seconds)
    changeInspectorPlayhead(state, { seconds: clamped, jump: state.snapshot.jump + 1 });
}
