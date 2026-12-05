import type { IWalkTempoClock } from "./IWalkTempoClock";
import type { IWalkTempoStrike } from "./IWalkTempoStrike";
import { makeWalkTempoClock as makeClock } from "./makeWalkTempoClock";

/**
 * Prepare the entrained clock before playback or footprint placement.
 *
 * The first strike retains its original time. Each subsequent step takes the
 * interval between its supplied strikes, with a rate of one at either
 * boundary so velocities agree across steps.
 *
 * @param planned The nominal sequence of heel strikes.
 * @param times Their entrained film-local seconds. If an endpoint has no
 *   given time, keep the planned step.
 * @returns Both maps of the clock, or nothing for fewer than two strikes.
 * @throws When an entrained interval is at most zero or at least twice the
 *   planned interval; the warp would stop or reverse.
 */
export function walkTempoEntrainment(
  planned: readonly IWalkTempoStrike[],
  times: readonly number[],
): IWalkTempoClock | undefined {
  return makeClock(planned, (index: number, planned: number): number => {
    const given: number | undefined = times[index + 1];
    const before: number | undefined = times[index];
    if (given === undefined || before === undefined) return planned;
    const lasts: number = given - before;
    if (lasts <= 0 || lasts >= 2 * planned)
      throw new Error(
        `An entrained step of ${lasts.toFixed(3)} s cannot carry its planned ${planned.toFixed(3)} s without running backwards`,
      );
    return lasts;
  });
}
