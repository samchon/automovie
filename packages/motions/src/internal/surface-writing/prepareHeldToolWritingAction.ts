import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { HELD_TOOL_WRITE } from "./HELD_TOOL_WRITE";

/** Stage the held pen's approach, stroke and lift in the named surface frame. */
export function prepareHeldToolWritingAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWrite>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    tool,
    tip,
    side,
    surface,
    ready,
    first,
    segments,
    lifted,
    approach,
    lift,
  } = context.params;
  const admitted: readonly IAutoMovieResult<number, IAutoMovieMotionError, null>[] = [
    readHumanValidation(context, (): number =>
      HumanMotionBound.above("ready.y", ready.y, 0, "m"),
    ),
    readHumanValidation(context, (): number =>
      HumanMotionBound.above("lifted.y", lifted.y, 0, "m"),
    ),
    readHumanValidation(context, (): number =>
      HumanMotionBound.above("approach", approach, 0, "s"),
    ),
    readHumanValidation(context, (): number =>
      HumanMotionBound.above("lift", lift, 0, "s"),
    ),
  ];
  const errors: IAutoMovieMotionError[] = admitted.flatMap(
    (
      finding: IAutoMovieResult<number, IAutoMovieMotionError, null>,
    ): readonly IAutoMovieMotionError[] =>
      finding.success ? [] : finding.errors,
  );
  if (errors.length !== 0) return { success: false, value: null, errors };
  const stroke: readonly IAutoMovieMotionHumanPhases.IPhase[] = segments.map(
    (
      { seconds }: AutoMovieMotionHumanHeldTool.IWriteSegment,
      i: number,
    ): IAutoMovieMotionHumanPhases.IPhase => ({
      name: i === 0 ? "strokeStart" : `strokeVertex${i}`,
      length: seconds,
      fixed: true,
      event: i === 0,
    }),
  );
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        {
          name: "approach",
          length: approach,
          fixed: true,
          event: false,
        },
        ...stroke,
        {
          name: "strokeEnd",
          length: lift,
          fixed: true,
        },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<string> = timing.value;
  const ratio: (seconds: number) => number = phases.linear("start", "end");
  return HELD_TOOL_WRITE(context, {
    clocks: [phases],
    assemblyWarnings: timing.warnings,
    operands: [
      {
        type: "custodyCarry",
        props: { prop: tool, sides: [side], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        // The course and its shares are built only once the pen is held.
        get props(): IAutoMovieMotionHumanPartTraceAlong["props"] {
          return {
            start: "start",
            end: "end",
            frame: surface,
            effector: { type: "held", prop: tool, site: tip },
            path: {
              type: "polyline",
              points: [
                ready,
                { ...first, y: 0 },
                ...segments.map((
                  { point }: AutoMovieMotionHumanHeldTool.IWriteSegment,
                ): IAutoMovieVector3 => ({
                  ...point,
                  y: 0,
                })),
                lifted,
              ],
            },
            ratios: [
              0,
              ...stroke.map(
                ({ name }: IAutoMovieMotionHumanPhases.IPhase): number =>
                  ratio(phases.time(name)),
              ),
              ratio(phases.time("strokeEnd")),
              1,
            ],
          };
        },
      },
    ],
  });
}
