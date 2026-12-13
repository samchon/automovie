import type {
  IAutoMovieMotionClock,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPhases,
} from "@automovie/interface";

import { prepareHumanInfluenceShape } from "../motion-influence/prepareHumanInfluenceShape";
import { prepareHumanTimedInfluence } from "../motion-influence/prepareHumanTimedInfluence";
import type { IHumanPhaseAlias } from "./IHumanPhaseAlias";
import type { IHumanPhaseReadProps } from "./IHumanPhaseReadProps";

/**
 * The phases' readers on a clock: each instant by its own name or an alias
 * for it, the clock's events less the silent ones, with an event for each
 * alias at its instant's share, and the influence over two instants.
 */
export function readAuthoredHumanPhases<Instant extends string>(
  clock: IAutoMovieMotionClock,
  props: IHumanPhaseReadProps,
): IAutoMovieMotionHumanPhases<Instant> {
  // The instant an alias names, or the instant itself: an authored name is
  // resolved here alone.
  const aliases: Map<string, string> | undefined = props.aliases.length === 0
    ? undefined
    : new Map(props.aliases.map((alias: IHumanPhaseAlias): [string, string] =>
        [alias.name, alias.instant],
      ));
  const silent: Set<string> | undefined = props.silent.length === 0
    ? undefined
    : new Set(props.silent);
  function name(instant: Instant): string {
    return aliases?.get(instant) ?? instant;
  }
  function at(instant: Instant): number {
    return clock.time(name(instant));
  }
  return {
    clock,
    end: clock.end,
    ...(props.uses.length === 0 ? {} : { uses: props.uses }),
    time: at,
    ratio: (start: Instant, end: Instant): ((t: number) => number) =>
      clock.ratio(name(start), name(end)),
    linear: (start: Instant, end: Instant): ((t: number) => number) =>
      clock.linear(name(start), name(end)),
    events: (): IAutoMovieMotionEvent[] => {
      const all: readonly IAutoMovieMotionEvent[] = clock.events();
      const events: IAutoMovieMotionEvent[] = silent === undefined
        ? [...all]
        : all.filter((event: IAutoMovieMotionEvent): boolean => !silent.has(event.name));
      if (aliases === undefined) return events;
      return [
        ...events,
        ...props.aliases.map(
          (alias: IHumanPhaseAlias): IAutoMovieMotionEvent => ({
            name: alias.name,
            time: clock.time(alias.instant),
          }),
        ),
      ].sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      );
    },
    influence: (
      spec: IAutoMovieMotionPhases.IInfluence<Instant>,
    ): ReturnType<typeof prepareHumanTimedInfluence<Instant>> =>
      prepareHumanTimedInfluence(at, spec, props.placement),
    shape: (
      spec: IAutoMovieMotionPhases.IShape<Instant>,
    ): ReturnType<typeof prepareHumanInfluenceShape<Instant>> => prepareHumanInfluenceShape(at, spec),
  };
}
