import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionClockInstant,
  IAutoMovieMotionEvent,
} from "@automovie/interface";

import { MOTION_CLOCK_END } from "../../compose/internal/MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "../../compose/internal/MOTION_CLOCK_START";
import { prepareMotionIntervalLinear } from "../../compose/internal/prepareMotionIntervalLinear";

/*
 * A clock from its end and its named instants.
 * Parameter end: The second the clock ends at, seconds from its start at 0.
 * Parameter instants: The named instants, in any order.
 * Returns: The clock.
 * On an end that is not positive, a reserved or repeated
 * name, or an instant outside the clock.
 */
export function motionClock(
  end: number,
  instants: readonly IAutoMovieMotionClockInstant[],
): IAutoMovieMotionClock {
  if (end <= 0) throw new Error("A clock lasts a positive time");
  const named: Map<string, IAutoMovieMotionClockInstant> = new Map([
    [MOTION_CLOCK_START, { name: MOTION_CLOCK_START, time: 0 }],
    [MOTION_CLOCK_END, { name: MOTION_CLOCK_END, time: end }],
  ]);
  const sorted: IAutoMovieMotionClockInstant[] = [];
  for (const instant of instants) {
    const name: string = instant.name;
    if (named.has(name)) throw new Error(`A clock names "${name}" once`);
    const time: number = instant.time;
    if (time < 0 || time > end + 1e-9)
      throw new Error(
        `The instant "${name}" lies outside the clock's duration`,
      );
    const owned: IAutoMovieMotionClockInstant = { name, time: Math.min(end, time) };
    named.set(name, owned);
    sorted.push(owned);
  }
  sorted.sort((a, b): number => a.time - b.time);
  function at(name: string): number {
    const owned: IAutoMovieMotionClockInstant | undefined = named.get(name);
    if (owned?.name === name) return owned.time;
    // The public instant records can be renamed while keeping their identity.
    let time: number | undefined;
    for (const instant of named.values())
      if (instant.name === name) {
        time = instant.time;
        break;
      }
    if (time === undefined)
      throw new Error(`The clock has no instant "${name}"`);
    return time;
  }
  function linear(start: string, end: string): (t: number) => number {
    return prepareMotionIntervalLinear(at(start), at(end));
  }
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  function progress(start: string, end: string): (t: number) => number {
    const ratio: (t: number) => number = linear(start, end);
    return (t: number): number => share(ratio(t));
  }
  function envelope(
    rise: readonly [string, string],
    fall: readonly [string, string],
  ): (t: number) => number {
    const risen: (t: number) => number = progress(rise[0], rise[1]);
    const fallen: (t: number) => number = progress(fall[0], fall[1]);
    return (t: number): number => Math.max(0, risen(t) - fallen(t));
  }
  return {
    end,
    instants: sorted,
    time: at,
    linear,
    ratio: progress,
    envelope,
    events: (): IAutoMovieMotionEvent[] =>
      sorted.map(
        (i: IAutoMovieMotionClockInstant): IAutoMovieMotionEvent => ({
          name: i.name,
          time: i.time,
        }),
      ),
  };
}
