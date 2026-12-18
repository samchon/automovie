import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { readHumanBeatTimes } from "../beat-clock/readHumanBeatTimes";
import type { IPhaseBeatTimes } from "./IPhaseBeatTimes";

/** Read each beat source once for all the phases of one clock. */
export function preparePhaseBeatTimes(
  context: IAutoMovieMotionHumanActionContext,
): IPhaseBeatTimes {
  const sources: Map<
    IAutoMovieMotionHumanPhases.IBeatSource,
    Map<number, ReturnType<typeof readHumanBeatTimes>>
  > = new Map();
  return (source, count): ReturnType<typeof readHumanBeatTimes> => {
    let counts: Map<number, ReturnType<typeof readHumanBeatTimes>> | undefined =
      sources.get(source);
    if (counts === undefined) sources.set(source, (counts = new Map()));
    let times: ReturnType<typeof readHumanBeatTimes> | undefined =
      counts.get(count);
    if (times === undefined)
      counts.set(count, (times = readHumanBeatTimes(context, source, count)));
    return times;
  };
}
