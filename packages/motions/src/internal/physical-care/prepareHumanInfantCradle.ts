import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPhases,
  type AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareInfantHold } from "./prepareInfantHold";

/** Plan the infant's cradle and its entry custody. */
export function prepareHumanInfantCradle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoldInfant>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { prop, hand, approachSeconds, holdSeconds, sway }: AutoMovieMotionHumanTasks.IHoldInfant =
    context.params;
  const grasp: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    {
      prop,
      side: hand,
      axis: "prop",
    },
  );
  if (!grasp.success) return grasp;
  const crook: AutoMovieHumanSide = grasp.value;
  const support: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    {
      side: crook === "left" ? "right" : "left",
      axis: "hand",
    },
  );
  if (!support.success) return support;
  const approach: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "approachSeconds",
    approachSeconds,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
  );
  if (!approach.success) return approach;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<
    "start" | "approach" | "held" | "relax" | "end"
  >, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "approach", length: approach.value, fixed: true, event: false },
        { name: "held", length: holdSeconds, fixed: true, event: false },
        { name: "relax", length: 0, fixed: true },
      ],
    },
  );
  if (!timing.success)
    return withContactWarnings(timing, grasp, support, approach);
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "held" | "relax" | "end"
  > = timing.value;
  return withContactWarnings(
    prepareInfantHold(context, {
      clocks: [phases],
      operands: [
        {
          type: "custodyCradle",
          props: {
            time: "held",
            prop,
            crook,
            sway,
          },
        },
      ],
      get interrupts(): ReturnType<typeof defineHumanCuts> {
        return defineHumanCuts({
          rows: [
            {
              target: "any",
              window: { start: "relax", end: 1 },
              keep: ["grip"],
            },
          ],
        });
      },
    }),
    grasp,
    support,
    approach,
    timing,
  );
}
