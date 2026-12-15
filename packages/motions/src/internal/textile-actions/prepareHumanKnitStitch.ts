import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrace,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";

/**
 * Stage the working needle relative to the resting needle's frame.
 *
 * @see https://media.craftyarncouncil.com/?q=node%2F313
 */
export function prepareHumanKnitStitch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.IKnitStitch>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    needle, tip, restingNeedle, ready, inserted, wrapped, drawn, slipped,
    insertSeconds, wrapSeconds, drawSeconds, slipSeconds, side, digits,
  }: AutoMovieMotionHumanTasks.IKnitStitch = context.params;
  if (needle === restingNeedle.prop)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: "restingNeedle.prop",
      value: needle,
      reason: "the working needle cannot trace a stitch relative to itself",
      fix: "name the other hand's needle as the resting frame",
    }, context.offset);
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.KnitInstant>, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "insert", length: insertSeconds, fixed: true, event: false },
        { name: "inserted", length: wrapSeconds, fixed: true },
        { name: "wrapped", length: drawSeconds, fixed: true },
        { name: "drawn", length: slipSeconds, fixed: true },
        { name: "slipped", length: 0, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.KnitInstant> = timing.value;
  const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const working: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> = AutoMovieMotionHumanCustody.prepareCarry(
    context,
    {
      phases,
      prop: needle,
      sides: [side],
      start: "start",
      end: "end",
    },
  );
  const carried: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry>[] = [
    working,
  ];
  if (restingNeedle.type === "held") {
    const support: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
      context,
      restingNeedle,
    );
    carried.push(
      support.success
        ? AutoMovieMotionHumanCustody.prepareCarry(context, {
            phases,
            prop: restingNeedle.prop,
            sides: [support.value],
            start: "start",
            end: "end",
          })
        : support,
    );
  }
  const resting: ReturnType<typeof AutoMovieMotionHumanCustody.prepareCarry> | undefined = carried[1];
  if (!working.success || resting?.success === false)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts: !working.success && resting?.success === true
        ? [resting, working]
        : carried,
    });
  const ratio: (time: number) => number = phases.linear("start", "end");
  // The trace reads the support arm before the ordinary carry layer runs.
  // Key only its solved shoulder, elbow and wrist. The grip owns the
  // fingers, and the working arm must not inherit another reach goal.
  const arm: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const angles: IAutoMovieMotionHumanArmAngles.IAngles =
    AutoMovieMotionHumanReach.prepareAngles(arm)(context.entry.pose);
  const posture: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
    digits: {},
    joints: {
      [`${arm}UpperArm`]: angles.upper,
      [`${arm}LowerArm`]: angles.lower,
      [`${arm}Hand`]: angles.hand,
    },
  };
  const steady: ReturnType<typeof AutoMovieMotionHumanPose.keys> =
    AutoMovieMotionHumanPose.keys(context, {
      phases,
      channels: [`${arm}Arm`],
      keys: [
        { time: "start", posture },
        { time: "end", posture },
      ],
    });
  if (!steady.success)
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [...carried, steady],
    }), timing);
  const trace: ReturnType<typeof AutoMovieMotionHumanTrace.along> =
    AutoMovieMotionHumanTrace.along(context, {
      phases,
      start: "start",
      end: "end",
      frame: restingNeedle,
      effector: { type: "held", prop: needle, site: tip },
      elbow: { type: "strain" },
      path: {
        type: "polyline",
        points: [ready, inserted, wrapped, drawn, slipped],
      },
      ratios: [
        0,
        ratio(phases.time("inserted")),
        ratio(phases.time("wrapped")),
        ratio(phases.time("drawn")),
        1,
      ],
    });
  return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: [
      ...carried,
      steady,
      trace,
      // The fingers move on their own keys only when the author gives some;
      // without any, the grip holds as the carry set it.
      ...(!trace.success || digits.length === 0
        ? []
        : [
            AutoMovieMotionHumanHand.sequence(
              AutoMovieMotionHumanAuthoring.over(context, [trace.value]),
              { phases, side, prop: needle, keys: digits },
            ),
          ]),
    ],
    decisive: "drawn",
  }), timing);
}
