import type { IInspectorPlayheadState } from "./IInspectorPlayheadState";
import { changeInspectorPlayhead } from "./changeInspectorPlayhead";

/** Validate a positive preview speed before publishing it. */
export function setInspectorPlayheadRate(
  state: IInspectorPlayheadState,
  rate: number,
): void {
  if (rate <= 0)
    throw new Error(`Inspector rate ${rate} is not a positive number`);
  changeInspectorPlayhead(state, { rate });
}
