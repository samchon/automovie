import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { prepareJitter as humanSkillPrepareJitter } from "../../striking-timing/human-skill/prepareJitter";
import { walkStepsTempo } from "../../walk-tempo/walkStepsTempo";

/**
 * A step period drawn from the performer's own tempo; a called gait keeps it.
 */
export function preparePeriod(
  context: IAutoMovieMotionHumanActionContext,
  gait: Pick<IAutoMovieMotionHumanWalkGait, "called">,
): (period: number) => number {
  if (gait.called === true) return (period: number): number => period;
  const jitter: ReturnType<typeof humanSkillPrepareJitter> =
    humanSkillPrepareJitter(context.skill);
  // The stream is stateless by index, so one stream serves every period.
  const tempo: ReturnType<typeof walkStepsTempo> = walkStepsTempo(context);
  return (period: number): number => jitter(tempo, period);
}
