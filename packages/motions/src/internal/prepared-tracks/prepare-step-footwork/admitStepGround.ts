import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { SIDES as PREPARE_STEP_FOOTWORK_SIDES } from "../../reference-frames/SIDES";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Admit a standing entry whose feet have stationary ground supports. */
export function admitStepGround(context: IAutoMovieMotionHumanActionContext): void {
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  for (const side of PREPARE_STEP_FOOTWORK_SIDES) {
    const support = AutoMovieMotionHumanEntry.support(context, `${side}Foot`);
    if (support?.support.kind === "ground") continue;
    throw createHumanMotionAbort({
      kind: "base",
      axis: "base",
      value: support?.support.kind ?? null,
      reason: `the ${side} foot needs a fixed ground plant at entry`,
      fix: "enter standing with both feet on the ground",
    });
  }
}
