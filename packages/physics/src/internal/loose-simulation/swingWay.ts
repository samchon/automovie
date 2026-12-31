import type { ILooseLag } from "./ILooseLag";
import { keepPace } from "./keepPace";
import { measurePair } from "./measurePair";
import type { readLagAnswers } from "./readLagAnswers";

/**
 * Bring a point that swung freely over a time to its distance from the next one on the way to what holds it.
 *
 * What holds the distance pulls along the line between both, which turns meanwhile. The answer of the spring to an even pull
 * whose line turns evenly lies along the line of one second, the centre of what the spring still shows of it at the end. So the
 * point goes along that line. Its speed takes the same share of the pull, and then loses what would change the distance. Both
 * miss the law only by what the pull and the rate of the turn change.
 *
 * @param places Where all points are at the end. The next one is done already, and the point itself is changed.
 * @param speeds Their speeds, in the same way.
 * @param begun Where they were at the begin.
 * @param laid Rest places at the begin, which tell the distances.
 * @param later The same at the end.
 * @param answers How the spring answers to an even pull and to one that grows evenly, and what is left of a push.
 * @param length Seconds, above 0.
 * @reference Hairer, Lubich and Wanner, Geometric Numerical Integration, 2nd edition, VII.1.4: a distance is kept by one push
 *   along its line at the begin, and its speed by another one at the end.
 */
export function swingWay(
  places: Float64Array,
  speeds: Float64Array,
  begun: Float64Array,
  laid: Float64Array,
  later: Float64Array,
  { point, parent }: Pick<ILooseLag.IPoint, "point" | "parent">,
  { gain, jerk, fades }: ReturnType<typeof readLagAnswers> & { readonly fades: number },
  length: number,
): void {
  const [at, on]: readonly [number, number] = [3 * point, 3 * parent];
  const wide: number = measurePair(later, point, parent);
  if (wide === 0) {
    places.copyWithin(at, on, on + 3);
    speeds.copyWithin(at, on, on + 3);
    return;
  }
  const [near, before]: readonly [number, number] = [measurePair(places, point, parent), measurePair(begun, point, parent)];
  // From one place no direction leads away, so the point goes on from there by itself.
  if (near === 0 && before === 0) return;
  const lineOf = (all: Float64Array, size: number): readonly number[] =>
    [0, 1, 2].map((axis) => (all[at + axis]! - all[on + axis]!) / size);
  const last: readonly number[] = near > 0 ? lineOf(places, near) : lineOf(begun, before);
  const first: readonly number[] = before > 0 ? lineOf(begun, before) : last;
  const share: number = gain > 0 ? jerk / gain : 1;
  const mixed: readonly number[] = first.map((value, axis) => value + share * (last[axis]! - value));
  const size: number = Math.sqrt(mixed.reduce((sum, value) => sum + value * value, 0));
  const way: readonly number[] = size > 0 ? mixed.map((value) => value / size) : last;
  const along: number = near * way.reduce((sum, value, axis) => sum + value * last[axis]!, 0);
  const lacks: number = (wide - near) * (wide + near);
  const room: number = along * along + lacks;
  /** Share of the pull that the speed shows per second, beside what the line at the end takes. */
  const quick: number = gain > jerk ? Math.max(0, (fades - gain) / (gain - jerk)) / length : 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    // A line that misses the distance altogether has turned too far, so the point goes straight there.
    const moves: number = along > 0 && room >= 0
      ? (lacks / (along + Math.sqrt(room))) * way[axis]!
      : (wide - near) * last[axis]!;
    places[at + axis]! += moves;
    speeds[at + axis]! += quick * moves;
  }
  keepPace(places, speeds, point, parent, laid === later ? 0 : (wide - measurePair(laid, point, parent)) / length);
}
