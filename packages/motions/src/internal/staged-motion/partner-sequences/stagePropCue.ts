import type {
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Stage a held prop's cue as a movement of the gripping arm. */
export function stagePropCue(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp.ICue>,
): IAutoMovieMotionHumanPrepared {
  const { approach, hand, hold, pose, prop, recover }: IAutoMovieMotionHumanStageProp.ICue =
    context.params;
  if (context.entry.holds[hand] !== prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "the named hand does not hold the cue prop at entry",
      fix: "enter after taking the prop in the named hand",
    });
  if (context.entry.holds[AutoMovieMotionHumanDominance.other(hand)] === prop)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "a prop cue keeps one grip, but both hands hold this prop",
      fix: "enter the cue with only the named hand holding the prop",
    });
  const phases: IAutoMovieMotionHumanPhases<"start" | "approach" | "accent" | "restore" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above("approach", approach, 0, "s"),
          fixed: true,
          event: false,
        },
        {
          name: "accent",
          length: AutoMovieMotionHumanRefusal.Bound.above("hold", hold, 0, "s"),
          fixed: true,
        },
        {
          name: "restore",
          length: AutoMovieMotionHumanRefusal.Bound.above("recover", recover, 0, "s"),
          fixed: true,
        },
      ],
    });
  const frame: IAutoMovieMotionFrameTargetRoot = { type: "root" };
  const entry: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    { target: { type: "root", entity: prop }, in: frame },
  )(0);
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(context, { phases });
  const display: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanCustody.move(
    AutoMovieMotionHumanAuthoring.over(context, [base]),
    {
      phases,
      frame,
      prop,
      lead: hand,
      path: [
        { time: "start", pose: entry },
        { time: "accent", pose },
        { time: "restore", pose },
        { time: "end", pose: entry },
      ],
      recourse: [],
    },
  );
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [display],
    overlay: true,
    decisive: "accent",
  });
}
