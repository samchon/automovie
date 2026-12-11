import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPhases,
} from "../../authoring";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";

/** Fit the spoon's course in the authored frame while holding the entry base. */
export function prepareHumanScoop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IScoop>,
): IAutoMovieMotionHumanPrepared {
  const {
    spoon,
    side,
    frame,
    ready,
    loaded,
    lifted,
    food,
    scoopSeconds,
    liftSeconds,
  }: AutoMovieMotionHumanUtensilTasks.IScoop = context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "loading" | "scooped" | "lifted" | "end"
  > =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "loading",
          length: AutoMovieMotionHumanRefusal.Bound.above("scoopSeconds", scoopSeconds, 0, "s"),
          fixed: true,
        },
        {
          name: "scooped",
          length: AutoMovieMotionHumanRefusal.Bound.above("liftSeconds", liftSeconds, 0, "s"),
          fixed: true,
        },
        { name: "lifted", length: 0, fixed: true },
      ],
    });
  const parts: IAutoMovieMotionHumanPreparedPart[] = [
    AutoMovieMotionHumanCustody.move(context, {
      phases,
      prop: spoon,
      lead: side,
      frame,
      path: [
        { time: "start", pose: ready },
        { time: "scooped", pose: loaded },
        { time: "lifted", pose: lifted },
      ],
    }),
  ];
  if (food !== undefined)
    parts.push(AutoMovieMotionHumanCustody.mount(context, {
      phases,
      time: "scooped",
      prop: food.prop,
      onto: spoon,
      point: food.point,
    }));
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts,
    decisive: "scooped",
    family: "scoop",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "handToFace", window: { start: 1, end: 1 }, keep: ["grip"] },
        { target: "scoop", window: { start: 1, end: 1 }, keep: ["grip"] },
        { target: "putDown", window: { start: 1, end: 1 }, keep: ["grip"] },
      ],
    }),
  });
}
