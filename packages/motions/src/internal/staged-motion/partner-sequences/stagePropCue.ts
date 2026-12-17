import type {
  IAutoMovieMotionFrameTargetRoot,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStageProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanDefaults,
  AutoMovieMotionHumanDominance,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "../../../primitives/human/authoring/index";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { compileMotionFoundation } from "../../motion-compiler/composition/compileMotionFoundation";
import { prepareHumanOperand } from "../../motion-compiler/composition/prepareHumanOperand";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { compileStagePropCue } from "./compileStagePropCue";

/** Stage a held prop's cue as a movement of the gripping arm. */
export function stagePropCue(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStageProp.ICue>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { approach, hand, hold, pose, prop, recover }: IAutoMovieMotionHumanStageProp.ICue =
    context.params;
  if (context.entry.holds[hand] !== prop)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "the named hand does not hold the cue prop at entry",
      fix: "enter after taking the prop in the named hand",
    }, context.offset);
  if (context.entry.holds[AutoMovieMotionHumanDominance.other(hand)] === prop)
    return refuseHumanMotion({
      kind: "affordance",
      axis: "hand",
      value: hand,
      reason: "a prop cue keeps one grip, but both hands hold this prop",
      fix: "enter the cue with only the named hand holding the prop",
    }, context.offset);
  for (const axis of ["approach", "hold", "recover"] as const) {
    const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      context.params[axis],
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
    if (!duration.success) return duration;
  }
  type Phase = "approach" | "accent" | "restore";
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Phase>> =
    AutoMovieMotionHumanPhases.sequenceResult<Phase>(context, {
      phases: [
        {
          name: "approach",
          length: approach,
          fixed: true,
          event: false,
        },
        {
          name: "accent",
          length: hold,
          fixed: true,
        },
        {
          name: "restore",
          length: recover,
          fixed: true,
        },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<Phase | "start" | "end"> = clock.value;
  const frame: IAutoMovieMotionFrameTargetRoot = { type: "root" };
  const origin: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareRelative>> = AutoMovieMotionHumanFrame.prepareRelative(
    context,
    { target: { type: "root", entity: prop }, in: frame },
  )(0);
  if (!origin.success) return withContactWarnings(origin, clock);
  const entry: IAutoMovieRigidTransform = origin.value;
  const base: IAutoMovieMotionHumanPreparedPart = compileMotionFoundation("entered")(
    context,
    phases,
  );
  const defaultMargin: number = AutoMovieMotionHumanDefaults.number(context, {
    key: "reach.margin",
  }).value;
  const entryElbow: number | undefined =
    context.entry.posture.joints[`${hand}LowerArm`]?.[0];
  // A held prop entered in a relaxed hanging arm already starts nearer full
  // extension than the default reach margin; admit cues up to the entry arm's
  // own elbow flexion without recruiting trunk recourse.
  const marginPart: ReturnType<typeof AutoMovieMotionHumanDefaults.override> | undefined =
    entryElbow !== undefined && entryElbow > 0 && entryElbow < defaultMargin
      ? AutoMovieMotionHumanDefaults.override(context, {
          overrides: [
            {
              key: "reach.margin",
              value: entryElbow,
              citation: "entered holding arm flexion",
            },
          ],
        })
      : undefined;
  const under: readonly IAutoMovieMotionHumanPreparedPart[] =
    marginPart?.success === true ? [base, marginPart.value] : [base];
  const display: IAutoMovieMotionHumanAuthoring.IPartOutcome = prepareHumanOperand(
    AutoMovieMotionHumanAuthoring.over(context, under),
    phases,
    "custodyMove",
    {
      type: "custodyMove",
      props: {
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
    },
    0,
  );
  return compileStagePropCue(context, {
    clocks: [phases],
    parts: [
      { ...clock, value: base },
      withContactWarnings(
        "success" in display ? display : { success: true, value: display },
        origin,
      ),
    ],
  });
}
