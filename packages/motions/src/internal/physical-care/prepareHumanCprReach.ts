import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring";
import type { AutoMovieMotionHumanTasks } from "../../tasks/AutoMovieMotionHumanTasks";

/**
 * Stage the kneeling performer's palms on the supplied contact frames, the
 * trunk leaning over them as far as the palms need, since the rescuer kneels
 * beside the casualty with the shoulders brought over the hands.
 *
 * @see https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines
 */
export function prepareHumanCprReach(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICprReach>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { leftPalm, rightPalm, reachSeconds, holdSeconds }: AutoMovieMotionHumanTasks.ICprReach =
    context.params;
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "approach" | "handsPlaced" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: reachSeconds, fixed: true, event: false },
      { name: "handsPlaced", length: holdSeconds, fixed: true },
    ],
  });
  const kneeling: ReturnType<typeof AutoMovieMotionHumanBase.kneel> =
    AutoMovieMotionHumanBase.kneel(context, { phases });
  if (!kneeling.success)
    return AutoMovieMotionHumanAuthoring.prepareResult(context, { phases, base: kneeling, parts: [] });
  const base: IAutoMovieMotionHumanPreparedPart = kneeling.value;
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: { ...kneeling, value: base },
    parts: [
      AutoMovieMotionHumanReach.both(context, {
        left: {
          phases,
          side: "left",
          recourse: ["lean"],
          stages: [
            {
              type: "goal",
              start: "handsPlaced",
              end: "end",
              touch: true,
              goal: {
                effector: { type: "hand", side: "left", surface: "palm" },
                target: leftPalm,
                align: "contact",
                track: "frozen",
              },
            },
          ],
        },
        right: {
          phases,
          side: "right",
          recourse: ["lean"],
          stages: [
            {
              type: "goal",
              start: "handsPlaced",
              end: "end",
              touch: true,
              goal: {
                effector: { type: "hand", side: "right", surface: "palm" },
                target: rightPalm,
                align: "contact",
                track: "frozen",
              },
            },
          ],
        },
      }),
    ],
    decisive: "handsPlaced",
  });
}
