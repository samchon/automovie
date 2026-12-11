import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse an option with the supported alternative. */
export function unsupported(
  axis: string,
  value: string | null,
  fix: string,
): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "parameter",
    axis,
    value,
    reason: `the level stepping gait does not support ${axis} for this route`,
    fix,
  });
}
