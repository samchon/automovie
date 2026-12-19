import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import type { AutoMovieMotionHumanTextile } from "../../templates/everyday/tasks/AutoMovieMotionHumanTextile";
import { performLayered } from "../layered-action/performLayered";

/** One named arrival of both hands in a course. */
interface IKey extends AutoMovieMotionHumanTextile.IStroke {
  /** The event of the arrival. */
  name: string;
}

/**
 * Take two points of a textile, bring the hands through a course and let go.
 *
 * @param context The textile, the points taken and the times around the course.
 * @param course The arrivals in order, at least one.
 * @param decisive The arrival that decides the action.
 * @param anchored Whether the points taken need the textile fixed elsewhere,
 *   as a lace tied around itself does.
 */
export function handleTextile(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTextile.ICourse>,
  course: readonly IKey[],
  decisive: string,
  anchored: boolean = false,
): ReturnType<typeof performLayered> {
  const { prop, grasp, approach, hold, withdraw }: AutoMovieMotionHumanTextile.ICourse =
    context.params;

  function take(side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
    function arrive(
      start: string,
      target: IAutoMovieMotionFrameTarget,
    ): IAutoMovieMotionHumanReach.IStage<string> {
      return {
        type: "goal",
        start,
        touch: true,
        goal: { effector: { type: "hand", side, surface: "grip" }, target },
      };
    }
    return AutoMovieMotionHumanGrip.on({
      target: {
        type: "material",
        entity: prop,
        particle: grasp[side].particle,
        ...(anchored ? { anchored } : {}),
      },
      side,
      time: "grasped",
      stages: [
        arrive("grasped", grasp[side].at),
        ...course.map((key) => arrive(key.name, key.to[side])),
      ],
      release: "released",
      back: "end",
      recourse: [],
    });
  }

  return performLayered<string>(context, {
    decisive,
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true, event: false },
        ...["grasped", ...course.map((key) => key.name)].map((name, index) => ({
          name,
          length: course[index]?.seconds ?? hold,
          fixed: true as const,
        })),
        { name: "released", length: withdraw, fixed: true },
      ],
    },
    limbs: [take("left"), take("right")],
  });
}
