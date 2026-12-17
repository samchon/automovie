import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";
import { KNIT_STITCH } from "./KNIT_STITCH";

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
  // The trace reads the support arm before the ordinary carry layer runs.
  // Key only its solved shoulder, elbow and wrist. The grip owns the
  // fingers, and the working arm must not inherit another reach goal.
  const arm: AutoMovieHumanSide = side === "right" ? "left" : "right";
  // Both grips are fitted before either is inspected. A refused grip publishes
  // its admitted sibling first, a refused steady arm stops before the trace,
  // and a refused trace never reads the digit keys.
  return KNIT_STITCH[restingNeedle.type === "held" ? 1 : 0](context, {
    clocks: [phases],
    admittedWarnings: timing.warnings,
    // The resting grip is fitted only after the working grip.
    get parts(): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
      if (restingNeedle.type !== "held") return [];
      const support: ReturnType<typeof humanStrokeSideOf> = humanStrokeSideOf(
        context,
        restingNeedle,
      );
      return [support.success
        ? AutoMovieMotionHumanCustody.prepareCarry(context, {
            phases,
            prop: restingNeedle.prop,
            sides: [support.value],
            start: "start",
            end: "end",
          })
        : support];
    },
    operands: [
      {
        type: "poseKeys",
        // The entry arm is read only once both grips are admitted.
        get props(): IAutoMovieMotionHumanPartPoseKeys<AutoMovieMotionHumanTasks.KnitInstant>["props"] {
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
          return {
            channels: [`${arm}Arm`],
            keys: [
              { time: "start", posture },
              { time: "end", posture },
            ],
          };
        },
      },
      {
        type: "traceAlong",
        // The ratios are read only once the steady arm is admitted.
        get props(): IAutoMovieMotionHumanPartTraceAlong<AutoMovieMotionHumanTasks.KnitInstant>["props"] {
          const ratio: (time: number) => number = phases.linear("start", "end");
          return {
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
          };
        },
      },
      { type: "handSequence", props: { side, prop: needle, keys: digits } },
      {
        type: "custodyCarry",
        props: { prop: needle, sides: [side], start: "start", end: "end" },
      },
    ],
  });
}
