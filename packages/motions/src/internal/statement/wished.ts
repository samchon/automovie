import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingInterval,
} from "@automovie/interface";

import type { AutoMovieMotionReach } from "../../primitives/target/AutoMovieMotionReach";
import { OPEN_TURNS } from "./OPEN_TURNS";
import type { StatementDraft } from "./StatementDraft";
import { stated } from "./stated";
import { windowOf } from "./windowOf";

/**
 * The wish that an end is at a target at a moment or over a time.
 *
 * @param from When the end sets out for it, unless the target states it itself.
 */
export function wished(
  id: string,
  when: IAutoMovieInstantReference | IAutoMovieStagingInterval,
  { end, target, hold, tolerance, approach, by, rank }: AutoMovieMotionReach.ITarget,
  from?: IAutoMovieInstantReference,
): StatementDraft {
  return stated({
    type: "goal" as const,
    id,
    when: windowOf(when),
    by,
    rank,
    approach: from === undefined ? approach : { from, ...approach },
    aim: stated({
      type: "frame" as const,
      in: target,
      frame: end,
      hold: { ...OPEN_TURNS, ...hold },
      tolerance,
    }),
  });
}
