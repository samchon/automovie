import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Keep the shown second inside a newly available duration. */
export function setInspectorPlayheadDuration(
  state: IInspectorPlayheadState,
  durationSeconds: number,
): void {
  if (durationSeconds <= 0)
    throw new Error(
      `Inspector duration ${durationSeconds} is not a positive number of seconds`,
    );
  changeInspectorPlayhead(state, {
    durationSeconds,
    seconds: Math.min(state.snapshot.seconds, durationSeconds),
  });
}
