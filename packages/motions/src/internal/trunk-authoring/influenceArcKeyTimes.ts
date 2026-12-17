import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type { IAutoMovieMotionInfluence } from "@automovie/interface";

import type { IInfluenceKeyTime } from "./IInfluenceKeyTime";

/**
 * The passing seconds that key a hinge's ramps finely enough for the root to
 * follow its arc about the hinge's pivot.
 *
 * A change is played from its keys as additive curves of the root's
 * displacement and rotation (`prepareHumanChange`), each interpolated on its
 * own. Between two keys a root `radius` metres from the pivot turned through
 * an angle `θ` leaves the arc by up to the chord's sagitta, `radius (1 -
 * cos(θ / 2))`, and the legs, closing on their keyed ankles, lift the feet by
 * as much. Keys at most `2 acos(1 - REFINEMENT / radius)` apart keep it within
 * the film's refinement. The ramp's minimum-jerk weight turns fastest at 15/8
 * of its mean rate, at the ramp's middle, so a ramp sweeping `degrees` at the
 * influence's peak takes `ceil(15/8 · degrees / step)` equal intervals, keyed
 * at the seconds between them as passes. The hold and the ramps' ends keep the
 * caller's own keys, and a second keyed both ways stays a stop.
 *
 * Parameter times: The change's own keys.
 * Parameter influence: The change's window and ramps.
 * Parameter degrees: The hinge's angle at the influence's full weight.
 * Parameter radius: The root's distance from the hinge's pivot, metres.
 * Returns: Those keys and the ramps' passing keys, in order.
 */
export function influenceArcKeyTimes(
  times: readonly IInfluenceKeyTime[],
  influence: IAutoMovieMotionInfluence,
  degrees: number,
  radius: number,
): IInfluenceKeyTime[] {
  const sweep: number = Math.abs(degrees * influence.peak);
  if (sweep === 0 || radius <= AutoMovieCoreFilmTolerance.REFINEMENT / 2)
    return [...times];
  const step: number =
    (2 *
      Math.acos(1 - AutoMovieCoreFilmTolerance.REFINEMENT / radius) *
      180) /
      Math.PI;
  const count: number = Math.ceil((15 / 8) * sweep / step);
  const { start, end, rise, fall }: IAutoMovieMotionInfluence = influence;
  const passes: IInfluenceKeyTime[] = [
    [start, start + rise],
    [end - fall, end],
  ].flatMap(([from, to]: number[]): IInfluenceKeyTime[] =>
    to! > from!
      ? Array.from(
          { length: count - 1 },
          (_unused: unknown, i: number): IInfluenceKeyTime => ({
            type: "pass",
            time: from! + ((i + 1) * (to! - from!)) / count,
          }),
        )
      : [],
  );
  return [...times, ...passes]
    .sort(
      (a: IInfluenceKeyTime, b: IInfluenceKeyTime): number =>
        a.time - b.time || Number(b.type === "stop") - Number(a.type === "stop"),
    )
    .filter(
      (
        key: IInfluenceKeyTime,
        i: number,
        all: readonly IInfluenceKeyTime[],
      ): boolean =>
        i === 0 || key.time > all[i - 1]!.time,
    );
}
