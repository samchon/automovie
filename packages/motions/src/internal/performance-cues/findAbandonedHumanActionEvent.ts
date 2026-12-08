import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { readPlannedHumanActionEvents } from "./readPlannedHumanActionEvents";
import { readPlayedHumanActionEvents } from "./readPlayedHumanActionEvents";

/**
 * The planned occurrence of an event the action does not play: one its plan
 * declares under the asked name and occurrence that falls outside the
 * realized interval, because a cut or a later action stopped it first.
 * Returns: The planned occurrence, or undefined when it is played or the
 * plan never declares it.
 */
export function findAbandonedHumanActionEvent(
  segment: IAutoMovieMotionHumanSegment,
  end: number,
  name: string,
  index: number,
  recorded?: readonly IAutoMovieScheduleCue[],
): IAutoMovieScheduleCue | undefined {
  const same: IAutoMovieScheduleCue[] = (recorded ?? readPlannedHumanActionEvents(segment)).filter(
    (event: IAutoMovieScheduleCue): boolean => event.name === name,
  );
  const kept: number[] = readPlayedHumanActionEvents(segment, end, same).map(
    (event: IAutoMovieScheduleCue): number => event.time,
  );
  // The asked index counts played occurrences only. Past them it names the
  // planned occurrences the realized interval left out, in plan order.
  if (index < kept.length) return undefined;
  return same.filter(
    (event: IAutoMovieScheduleCue): boolean => !kept.includes(event.time),
  )[index - kept.length];
}
