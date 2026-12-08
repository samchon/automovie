import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

/**
 * The draw stream one channel shares across every instance of an action, for
 * a sequence indexed by the instance.
 * Parameter skill: The skill, carrying the chain seed.
 * Parameter subject: The performer's id.
 * Parameter action: The action's stable id (its anchor or its name).
 * Parameter channel: The quantity drawn.
 * Returns: The stream.
 */
export function series(
  skill: IAutoMovieMotionHumanSkill,
  subject: string,
  action: string,
  channel: string,
): IAutoMovieRandom {
  return AutoMovieEngineRandom.createRandom(
    AutoMovieEngineRandom.deriveSeed(
      skill.seed,
      subject,
      action,
      "series",
      channel,
    ),
  );
}
