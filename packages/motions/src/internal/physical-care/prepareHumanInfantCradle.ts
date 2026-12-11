import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Plan the infant's cradle and its entry custody. */
export function prepareHumanInfantCradle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IHoldInfant>,
): IAutoMovieMotionHumanPrepared {
  const { prop, hand, approachSeconds, holdSeconds, sway }: AutoMovieMotionHumanTasks.IHoldInfant =
    context.params;
  const crook: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
    prop,
    side: hand,
    axis: "prop",
  });
  AutoMovieMotionHumanEntry.free(context, {
    side: crook === "left" ? "right" : "left",
    axis: "hand",
  });
  HumanMotionBound.above(
    "approachSeconds",
    approachSeconds,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "held" | "relax" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approachSeconds, fixed: true, event: false },
      { name: "held", length: holdSeconds, fixed: true, event: false },
      { name: "relax", length: 0, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.cradle(context, {
        phases,
        time: "held",
        prop,
        crook,
        sway,
      }),
    ],
    decisive: "held",
    family: "holdInfant",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "any", window: { start: "relax", end: 1 }, keep: ["grip"] },
      ],
    }),
  });
}
