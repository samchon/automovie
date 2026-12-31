import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILagCourse } from "./ILagCourse";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLagged } from "./ILooseLagged";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { readLagAnswers } from "./readLagAnswers";
import { swingWay } from "./swingWay";

/**
 * Bring each point back to where it would hang over a time, and to its distance from the next one on the way to what holds it.
 *
 * It does not swing over. It is the exact answer of a spring with critical damping whose end moves on a cubic, and what holds the
 * distance pulls beside that.
 *
 * @param course Where all points would hang over that time.
 */
export function swingLag(
  one: ILooseCase,
  span: ILooseSpan,
  lag: ILooseLag,
  from: ILooseState,
  start: number,
  end: number,
  course: ILagCourse,
): ILooseLagged {
  if (lag.points.length) one.work?.debit("operations", lag.points.length);
  const length: number = end - start;
  const begun: ILooseState = {
    ...from,
    places: from.places.slice(),
    speeds: from.speeds.slice(),
  };
  const places: Float64Array = from.places.slice();
  const speeds: Float64Array = new Float64Array(places.length);
  for (const { point } of one.ties)
    for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
      begun.places[at] = course.from[at]!;
      begun.speeds[at] = course.leads[at]!;
      places[at] = course.to[at]!;
      speeds[at] = course.leaves[at]!;
    }
  const [laid, later]: readonly [Float64Array, Float64Array] = [span.base(start), span.base(end)];
  for (const [number, own] of lag.points.entries()) {
    const { point, parent } = own;
    const rate: number = course.rates[number]!;
    const rl: number = rate * length;
    const fades: number = rate === Infinity ? 0 : AutoMovieGeometryMath.exp(-rl);
    const answers: ReturnType<typeof readLagAnswers> = rate === Infinity ? AT_ONCE : readLagAnswers(rl, fades);
    const behindA: number = answers.gain * length * length;
    const behindJ: number = answers.jerk * length * length * length;
    for (let at: number = 3 * point; at < 3 * point + 3; ++at) {
      const speed: number = course.speeds[at]!;
      const gain: number = course.gains[at]!;
      const jerk: number = course.jerks[at]!;
      const goes: number = speed + gain * length + 0.5 * jerk * length * length;
      if (rate === Infinity) {
        places[at] = course.to[at]!;
        speeds[at] = goes;
        continue;
      }
      if (rate === 0) {
        places[at] = from.places[at]! + from.speeds[at]! * length;
        speeds[at] = from.speeds[at]!;
        continue;
      }
      const off: number = from.places[at]! - course.from[at]!;
      const slips: number = from.speeds[at]! - speed;
      const swing: number = slips + rate * off;
      // The first part comes back from where it was, the others stay behind an end that speeds up.
      places[at] =
        course.to[at]! +
        fades * (off + swing * length) -
        behindA * gain -
        behindJ * jerk;
      speeds[at] =
        goes +
        fades * (slips - rate * swing * length) -
        length * fades * gain -
        behindA * jerk;
    }
    if (point !== parent)
      swingWay(places, speeds, begun.places, laid, later, own, { ...answers, fades }, length);
  }
  return { begun, places, speeds };
}

/** What lies where it is held shows nothing of an earlier pull. */
const AT_ONCE: ReturnType<typeof readLagAnswers> = { gain: 0, jerk: 0 };
