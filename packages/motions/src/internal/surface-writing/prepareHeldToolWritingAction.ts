import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanTrace,
} from "../../authoring";
import type { AutoMovieMotionHumanHeldTool } from "../../handling/AutoMovieMotionHumanHeldTool";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Stage the held pen's approach, stroke and lift in the named surface frame. */
export function prepareHeldToolWritingAction(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWrite>,
): IAutoMovieMotionHumanPrepared {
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
  AutoMovieMotionHumanRefusal.Bound.above("ready.y", ready.y, 0, "m");
  AutoMovieMotionHumanRefusal.Bound.above("lifted.y", lifted.y, 0, "m");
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
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "approach",
            approach,
            0,
            "s",
          ),
          fixed: true,
          event: false,
        },
        ...stroke,
        {
          name: "strokeEnd",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "lift",
            lift,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
  const ratio: (seconds: number) => number = phases.linear("start", "end");
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: tool,
        sides: [side],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanTrace.along(context, {
        phases,
        start: "start",
        end: "end",
        frame: surface,
        effector: { type: "held", prop: tool, site: tip },
        path: {
          type: "polyline",
          points: [
            ready,
            { ...first, y: 0 },
            ...segments.map(({ point }: AutoMovieMotionHumanHeldTool.IWriteSegment): IAutoMovieVector3 => ({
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
      }),
    ],
    family: "write",
    decisive: "strokeStart",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "write", window: { start: 1, end: 1 }, keep: ["grip"] },
      ],
    }),
  });
}
