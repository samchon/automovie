import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseHung } from "./ILooseHung";
import type { ILooseLag } from "./ILooseLag";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { courseOfLag } from "./courseOfLag";
import { hangThirds } from "./hangThirds";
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
 * @param hung Where all points would hang at the begin, the thirds and the end, where it is read already.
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
  hung: readonly [ILooseHung, ILooseHung, ILooseHung, ILooseHung] = hangThirds(one, lag, span.base, start, end),
): ILooseFrame {
  const length: number = end - start;
  const course = courseOfLag(length, hung);
  const begun: ILooseState = {
    ...from,
    places: from.places.slice(),
    speeds: from.speeds.slice(),
  };
  readTies(one, start, "right", begun.places, begun.speeds);
  const places: Float64Array = from.places.slice();
  const speeds: Float64Array = new Float64Array(places.length);
  readTies(one, end, "left", places, speeds);
  for (const [number, { point }] of lag.points.entries()) {
    const rate: number = course.rates[number]!;
    if (rate === Infinity) {
      for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
        const speed: number = course.speeds[at]!;
        const gain: number = course.gains[at]!;
        const jerk: number = course.jerks[at]!;
        places[at] = course.to[at]!;
        speeds[at] = speed + gain * length + 0.5 * jerk * length * length;
      }
      continue;
    }
    if (rate === 0) {
      for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
        places[at] = from.places[at]! + from.speeds[at]! * length;
        speeds[at] = from.speeds[at]!;
      }
      continue;
    }
    const rl: number = rate * length;
    const fades: number = AutoMovieGeometryMath.exp(-rl);
    const small: boolean = rl < 1e-4;
    const invR: number = 1 / rate;
    const invR2: number = invR * invR;
    const invR3: number = invR2 * invR;
    const behindA: number = small
      ? 0.5 * length * length * (1 - (2 / 3) * rl + 0.25 * rl * rl)
      : 0;
    const behindJ: number = small
      ? (length * length * length / 6) * (1 - 0.5 * rl + 0.15 * rl * rl)
      : 0;
    const velA: number = small ? length * fades : 0;
    const velJ: number = small
      ? 0.5 * length * length * (1 - (2 / 3) * rl + 0.25 * rl * rl)
      : 0;
    for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
      const speed: number = course.speeds[at]!;
      const gain: number = course.gains[at]!;
      const jerk: number = course.jerks[at]!;
      const goes: number = speed + gain * length + 0.5 * jerk * length * length;
      const off: number = from.places[at]! - course.from[at]!;
      const slips: number = from.speeds[at]! - speed;
      if (small) {
        const swing: number = slips + rate * off;
        places[at] =
          course.to[at]! +
          fades * (off + swing * length) -
          behindA * gain -
          behindJ * jerk;
        speeds[at] =
          goes +
          fades * (slips - rate * swing * length) -
          velA * gain -
          velJ * jerk;
      } else {
        // Exact closed-form particular + homogeneous solution for critically-damped
        // 2nd-order spring-damper driven by a cubic target u(t) = u0 + v0 t + (a0/2) t^2 + (j0/6) t^3.
        const p1: number = -jerk * invR2;
        const p0: number = -gain * invR2 + 2 * jerk * invR3;
        const aCoeff: number = off - p0;
        const bCoeff: number = slips - p1 + rate * aCoeff;
        const hom: number = aCoeff + bCoeff * length;
        places[at] = course.to[at]! + p0 + p1 * length + fades * hom;
        speeds[at] = goes + p1 + fades * (bCoeff - rate * hom);
      }
    }
  }
  const free: Float64Array = places.slice();
  keepWays(lag, places, span.base(end));
  const { marks, depth } = keepOut(one, pairs, places, end, from.marks);
  for (const { point } of lag.points)
    for (let at: number = 3 * point; at < 3 * point + 3; ++at)
      speeds[at] += (places[at] - free[at]) / length;
  const state: ILooseState = {
    ...from,
    places,
    speeds,
    marks,
    before: places,
    past: speeds,
    rest: places,
    step: 0,
    since: end,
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
