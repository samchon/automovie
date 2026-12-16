import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartTraceAlong,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { SEW_STITCH } from "./SEW_STITCH";

/**
 * Stage the running stitch and the needle hand's timed digit keys.
 *
 * @see https://extension.usu.edu/sanpete/files/Sewing_Curriculum_1.pdf#page=10
 */
export function prepareHumanSewStitch(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ISewStitch>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const {
    needle, tip, fabric, ready, pierced, underFabric, emerged, drawn,
    insertSeconds, passSeconds, emergeSeconds, drawSeconds, side, digits,
  }: AutoMovieMotionHumanTasks.ISewStitch = context.params;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.SewInstant>, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "insert", length: insertSeconds, fixed: true, event: false },
        { name: "pierced", length: passSeconds, fixed: true },
        { name: "underFabric", length: emergeSeconds, fixed: true },
        { name: "emerged", length: drawSeconds, fixed: true },
        { name: "drawn", length: 0, fixed: true },
      ],
    },
  );
  if (!timing.success) return timing;
  const phases: IAutoMovieMotionHumanPhases<AutoMovieMotionHumanTasks.SewInstant> = timing.value;
  // A refused grip publishes only the base and itself, without timing
  // findings. A failed trace must not read the keys. An empty sequence
  // retains the carry grip.
  return SEW_STITCH(context, {
    clocks: [phases],
    assemblyWarnings: timing.warnings,
    operands: [
      {
        type: "custodyCarry",
        props: { prop: needle, sides: [side], start: "start", end: "end" },
      },
      {
        type: "traceAlong",
        // The ratios are read only once the needle grip is admitted.
        get props(): IAutoMovieMotionHumanPartTraceAlong<AutoMovieMotionHumanTasks.SewInstant>["props"] {
          const ratio: (time: number) => number = phases.linear("start", "end");
          return {
            start: "start",
            end: "end",
            frame: fabric,
            effector: { type: "held", prop: needle, site: tip },
            path: {
              type: "polyline",
              points: [ready, pierced, underFabric, emerged, drawn],
            },
            ratios: [
              0,
              ratio(phases.time("pierced")),
              ratio(phases.time("underFabric")),
              ratio(phases.time("emerged")),
              1,
            ],
          };
        },
      },
      { type: "handSequence", props: { side, prop: needle, keys: digits } },
    ],
  });
}
