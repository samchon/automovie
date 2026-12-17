import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanReach,
} from "../../primitives/human/authoring";
import type { AutoMovieMotionHumanTextile } from "../../templates/everyday/tasks/AutoMovieMotionHumanTextile";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import type { IHumanTextileCourseKey } from "./IHumanTextileCourseKey";
import { humanTextileCourseStage } from "./humanTextileCourseStage";

/** Reach both hands, then grip the material only when every reach is admitted. */
export function prepareHumanTextileCourseParts(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTextile.ICourse>,
  phases: IAutoMovieMotionHumanPhases<string>,
  course: readonly IHumanTextileCourseKey[],
  final: IHumanTextileCourseKey,
): readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
  const { prop, grasp } = context.params;
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  type Part = IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null>;
  const reaches: readonly Part[] = sides.map((
    side: AutoMovieHumanSide,
  ): Part => {
    const prepared: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> =
      AutoMovieMotionHumanReach.prepareArm(context, {
        phases,
        side,
        stages: [
          humanTextileCourseStage(side, "grasped", grasp[side].at),
          ...course.map((
            key: IHumanTextileCourseKey,
          ): IAutoMovieMotionHumanReach.IStage<string> =>
            humanTextileCourseStage(side, key.name, key.to[side], key === final ? "released" : key.name),
          ),
        ],
        back: "end",
        recourse: [],
      });
    return prepared.success
      ? { ...prepared, value: joinHumanParts([...prepared.value.base, prepared.value.part]) }
      : prepared;
  });
  return reaches.every((reach: Part): boolean => reach.success)
    ? [...reaches, ...sides.map((
      side: AutoMovieHumanSide,
    ): ReturnType<typeof AutoMovieMotionHumanGrip.soft> =>
        AutoMovieMotionHumanGrip.soft(context, {
          phases, side, prop,
          particle: grasp[side].particle, time: "grasped", end: "released",
        }),
      )]
    : [...reaches.filter((reach: Part): boolean => reach.success),
        ...reaches.filter((reach: Part): boolean => !reach.success)];
}
