import type { IAutoMovieMotionClock } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPhaseAlias } from "./IHumanPhaseAlias";
import { MOTION_CLOCK_END } from "./MOTION_CLOCK_END";
import { MOTION_CLOCK_START } from "./MOTION_CLOCK_START";

/**
 * The added names with the instant each names on the clock, each refused on its
 * axis when it repeats an instant of the clock or another added name.
 */
export function prepareHumanPhaseAliases(
  axis: string,
  names: Readonly<Partial<Record<string, string>>>,
  clock: IAutoMovieMotionClock,
  instants: readonly string[],
  instantOf: (instant: string) => string,
): IHumanPhaseAlias[] {
  const occupied: Set<string> = new Set([
    MOTION_CLOCK_START,
    MOTION_CLOCK_END,
    ...instants,
    ...clock.instants.map(({ name }): string => name),
  ]);
  return Object.entries(names).map(
    ([instant, alias]: [string, string | undefined]): IHumanPhaseAlias => {
      if (alias === undefined || occupied.has(alias))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.${instant}`,
          value: alias,
          reason: `"${alias}" already names an instant`,
          fix: "give each added name a word no instant of the phases takes",
        });
      occupied.add(alias);
      return { name: alias, instant: instantOf(instant) };
    },
  );
}
