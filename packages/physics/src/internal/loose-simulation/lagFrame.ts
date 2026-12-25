import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseLag } from "./ILooseLag";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { courseOfLag } from "./courseOfLag";
import { keepOut } from "./keepOut";
import { keepWays } from "./keepWays";
import { readTies } from "./readTies";
import { sampleState } from "./sampleState";

/**
 * Let everything follow what carries it over one frame.
 *
 * Each point comes back to where it would hang without swinging over, by the exact answer of a spring with critical damping
 * whose end moves on a parabola. So a frame may be as long as it likes. Behind that each point goes to its distance from the
 * next one on the way to what holds it, and out of the solids.
 *
 * @param pairs The points with the solids that they meet.
 * @reference [three-vrm](https://github.com/pixiv/three-vrm): the spring bone, one pass from the root outwards that turns
 *   each bone toward its rest, keeps its length and pushes it out of colliders
 */
export function lagFrame(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  pairs: readonly ILoosePair[],
  from: ILooseState,
  start: number,
  end: number,
): ILooseFrame {
  const length: number = end - start;
  const course = courseOfLag(one, lag, span.base, start, end);
  const begun: ILooseState = { ...from, places: from.places.slice(), speeds: from.speeds.slice() };
  readTies(one, start, "right", begun.places, begun.speeds);
  const places: Float64Array = from.places.slice();
  const speeds: Float64Array = new Float64Array(places.length);
  readTies(one, end, "left", places, speeds);
  for (const [number, { point }] of lag.points.entries()) {
    const rate: number = course.rates[number];
    const fades: number = AutoMovieGeometryMath.exp(-rate * length);
    /** Metres by which the point stays behind for each metre per second squared. */
    const behind: number = rate > 0
      ? (1 - (1 + rate * length) * fades) / (rate * rate)
      : (length * length) / 2;
    for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
      const [speed, gain]: [number, number] = [course.speeds[at], course.gains[at]];
      const goes: number = speed + gain * length;
      if (rate === Infinity) {
        places[at] = course.to[at];
        speeds[at] = goes;
        continue;
      }
      const off: number = from.places[at] - course.from[at];
      const slips: number = from.speeds[at] - speed;
      const swing: number = slips + rate * off;
      places[at] = course.to[at] + fades * (off + swing * length) - behind * gain;
      speeds[at] = goes + fades * (slips - rate * swing * length) - gain * length * fades;
    }
  }
  const free: Float64Array = places.slice();
  keepWays(lag, places, span.base(end));
  const { sunk, depth } = keepOut(one, pairs, places, end, from.sunk);
  for (const { point } of lag.points)
    for (let at: number = 3 * point; at < 3 * point + 3; ++at)
      speeds[at] += (places[at] - free[at]) / length;
  const state: ILooseState = {
    ...from, places, speeds, sunk, before: places, past: speeds, rest: places, step: 0, since: end,
  };
  return {
    start,
    end,
    count: 1,
    states: [
      sampleState(one, begun, start, "right"),
      sampleState(one, state, end, "left"),
    ],
    steps: [],
    cases: [],
    cuts: [],
    growth: null,
    one,
    state,
    span,
    depth,
    fault: null,
  };
}
