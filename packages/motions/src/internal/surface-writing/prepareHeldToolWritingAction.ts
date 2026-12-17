import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanHeldTool } from "../../templates/interaction/handling/AutoMovieMotionHumanHeldTool";
import { HELD_TOOL_WRITE } from "./HELD_TOOL_WRITE";

/** Draw the held pen's tip down to the paper, through the stroke's vertices and off. */
export function prepareHeldToolWritingAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWrite>,
): ReturnType<typeof HELD_TOOL_WRITE> {
  const {
    tool, tip, side, surface, ready, first, segments, lifted, approach, lift,
  }: AutoMovieMotionHumanHeldTool.IWrite = context.params;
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
  return HELD_TOOL_WRITE(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        ...stroke,
        { name: "strokeEnd", length: lift, fixed: true },
      ],
    },
    operands: [
      {
        type: "custodyCarry",
        props: { prop: tool, sides: [side], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        props: {
          effector: { type: "held", prop: tool, site: tip },
          frame: surface,
          path: {
            type: "polyline",
            points: [
              ready,
              { ...first, y: 0 },
              ...segments.map((
                { point }: AutoMovieMotionHumanHeldTool.IWriteSegment,
              ): IAutoMovieVector3 => ({ ...point, y: 0 })),
              lifted,
            ],
          },
          passes: [
            "start",
            ...stroke.map(({ name }: IAutoMovieMotionHumanPhases.IPhase): string => name),
            "strokeEnd",
            "end",
          ],
          start: "start",
          end: "end",
        },
      },
    ],
  });
}
