import { AutoMovieCoreRandom } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

/**
 * The draw stream of one channel of one action instance.
 * Parameter skill: The skill, carrying the chain seed.
 * Parameter subject: The performer's id.
 * Parameter action: The action's stable id (its anchor or its name).
 * Parameter instance: Which occurrence of that id in the performer's chain.
 * Parameter channel: The quantity drawn.
 * Returns: The stream.
 */
export function stream(
  skill: IAutoMovieMotionHumanSkill,
  subject: string,
  action: string,
  instance: number,
  channel: string,
): IAutoMovieRandom {
  return AutoMovieCoreRandom.createRandom(
    AutoMovieCoreRandom.deriveSeed(
      skill.seed,
      subject,
      action,
      String(instance),
      channel,
    ),
  );
}
