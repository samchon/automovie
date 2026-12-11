import type { IAutoMovieMotionTarget } from "@automovie/interface";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";


/** An along site requires a prop contact, before the share is read. */
export function readHumanTouchPropTarget(
  target: IAutoMovieMotionTarget,
): Extract<IAutoMovieMotionTarget, { kind: "prop" }> {
  if (target.kind === "prop") return target;
  throw createHumanMotionAbort({
    kind: "affordance",
    axis: "site",
    value: target.kind,
    feasible: { kind: "alternatives", values: ["prop"] },
    reason: "a site along a contact is stated on a prop's contact",
    fix: "aim the touch at a prop's contact, or state the site as an offset",
  });
}
