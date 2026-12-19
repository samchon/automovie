import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
} from "@automovie/interface";

/**
 * The source of an action's variation.
 * Parameter context: The action's skill and series.
 * Parameter manner: The manner; its `variation` and `consistency` are read.
 * Returns: The source, `undefined` when variation is absent or zero.
 */
export function motionHumanVariation(
  context: Pick<IAutoMovieMotionHumanActionContext, "skill" | "series">,
  manner: Pick<IAutoMovieMotionManner, "variation" | "consistency"> | undefined,
): IAutoMovieMotionHumanVariation.ISource | undefined {
  const variation: number = manner?.variation ?? 0;
  if (variation === 0) return undefined;
  const consistency: number | undefined = manner?.consistency;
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
