import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * The source of an action's variation.
 * Parameter context: The action's skill and series.
 * Parameter manner: The manner; its `variation` and `consistency` are read.
 * Returns: The source, or `undefined` when the variation is absent or 0.
 * When an active variation or its consistency lies outside [0,
 * 1].
 */
export function motionHumanVariation(
  context: Pick<IAutoMovieMotionHumanActionContext, "skill" | "series">,
  manner: Pick<IAutoMovieMotionManner, "variation" | "consistency"> | undefined,
): IAutoMovieMotionHumanVariation.ISource | undefined {
  const variation: number = manner?.variation ?? 0;
  AutoMovieMotionHumanRefusal.Bound.within("manner.variation", variation, 0, 1);
  if (variation === 0) return undefined;
  const consistency: number | undefined = manner?.consistency;
  if (consistency !== undefined)
    AutoMovieMotionHumanRefusal.Bound.within("manner.consistency", consistency, 0, 1);
  return {
    skill:
      consistency === undefined
        ? context.skill
        : {
            ...context.skill,
            axes: {
              ...context.skill.axes,
              path: consistency,
              timing: consistency,
            },
          },
    variation,
    series: (key: string): IAutoMovieMotionHumanActionContext.ISeries =>
      context.series(`variation/${key}`),
  };
}
