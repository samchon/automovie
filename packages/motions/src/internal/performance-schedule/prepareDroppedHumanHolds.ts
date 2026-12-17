import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { HUMAN_HOLD_FAILURES } from "../human-refusal-diagnostics/HUMAN_HOLD_FAILURES";

/**
 * Follow only a grip that a refused producer would have supplied to the
 * requested hand. A different person or prop, an earlier clock and an
 * intervening acquisition do not read that refusal.
 */
export function prepareDroppedHumanHolds(): (
  person: IAutoMovieMotionHumanSegment.IPerson,
  start: number,
  finding: IAutoMovieMotionError,
  origin: IAutoMovieMotionError.IDroppedAction,
) => IAutoMovieMotionError.IDroppedAction | undefined {
  interface IMissed {
    start: number;
    side: AutoMovieHumanSide;
    cause: IAutoMovieMotionError.IDroppedAction;
  }
  type Person = IAutoMovieMotionHumanSegment.IPerson;
  const missing = new Map<Person, Map<string, IMissed>>();
  return (
    person: Person,
    start: number,
    finding: IAutoMovieMotionError,
    origin: IAutoMovieMotionError.IDroppedAction,
  ): IAutoMovieMotionError.IDroppedAction | undefined => {
    const request = HUMAN_HOLD_FAILURES.get(finding);
    if (request === undefined) return;
    const { prop, side } = request;
    if (request.role === "acquire") {
      if (side === undefined) return;
      let props = missing.get(person);
      if (props === undefined) missing.set(person, (props = new Map()));
      props.set(prop, { start, side, cause: origin });
      return;
    }
    const missed = missing.get(person)?.get(prop);
    if (missed === undefined || start < missed.start ||
        (side !== undefined && side !== missed.side) ||
        person.holds.some((hold) => hold.prop === prop &&
          hold.start <= start && hold.end > missed.start)) return;
    return missed.cause;
  };
}
