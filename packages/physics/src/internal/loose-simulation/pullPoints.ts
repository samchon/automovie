import { inFluidOutline } from "../influence/inFluidOutline";
import { readAcceleration } from "../influence/readAcceleration";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseLag } from "./ILooseLag";
import type { ILooseLaw } from "./ILooseLaw";
import { readFluid } from "./readFluid";
import { readLawFrame } from "./readLawFrame";
import { readSurface } from "./readSurface";

/**
 * Read what pulls at each point that follows: its weight, the fields, and the push and the lift of the fluid it is in, for
 * each kilogram.
 *
 * The push is that on a thing that lies square to the stream, so it does not depend on how the point hangs. A fluid with a
 * surface holds what is below it, and one without a surface what is in none of the others.
 *
 * @param places Where what holds a point carries it, three numbers each. How the point itself lags does not count, so
 *   nothing swings against the stream.
 * @param speeds Metres per second at which it is carried there.
 * @returns Metres per second squared, three numbers for each point of the request.
 */
export function pullPoints(
  one: ILooseCase,
  { points }: ILooseLag,
  places: Float64Array,
  speeds: Float64Array,
  second: number,
  side: "left" | "right",
): Float64Array {
  const { props: { gravity }, laws, owners } = one;
  const falls: Float64Array = new Float64Array(places.length);
  for (const { point } of points)
    falls.set([gravity.x, gravity.y, gravity.z], 3 * point);
  const acting: readonly ILooseLaw[] = laws.filter(
    ({ law: { during: { start, end } } }) => (side === "right"
      ? second >= start && second < end
      : second > start && second <= end),
  );
  if (acting.length === 0) return falls;

  const still: Float64Array = new Float64Array(0);
  for (const pull of acting) {
    const { law, matters } = pull;
    if (law.type !== "field") continue;
    const frame: Float64Array = readLawFrame(one, pull, places, still, second);
    for (const { point } of points) {
      if (!matters.includes(owners[point])) continue;
      const more: readonly number[] = readAcceleration(
        law,
        second,
        frame,
        places.subarray(3 * point, 3 * point + 3),
      );
      for (let axis: number = 0; axis < 3; ++axis)
        falls[3 * point +
        axis] += more[axis];
    }
  }
  const pulls: Float64Array = falls.slice();
  /** Whether a fluid holds a point already. */
  const taken: Uint8Array = new Uint8Array(owners.length);
  for (const bounded of [true, false])
    for (const pull of acting) {
      const { law, wave, matters } = pull;
      if (law.type !== "fluid" || law.bounded !== bounded) continue;
      const frame: Float64Array = readLawFrame(
        one,
        pull,
        places,
        still,
        second,
      );
      for (const { point, takes, faces } of points) {
        if (taken[point] === 1 || !matters.includes(owners[point])) continue;
        const place: readonly number[] = [
          ...places.subarray(3 * point, 3 * point + 3),
        ];
        if (bounded && law.volume && (
          (law.volume.bedY !== undefined && place[1] < law.volume.bedY) ||
          !inFluidOutline(law.volume, frame, place[0], place[1], place[2])
        )) continue;
        // Wetting and drag use the same displaced particle at this point.
        const surface = readSurface(wave, frame, second, place);
        if (bounded) {
          const above: number = place.reduce(
            (sum, value, axis) => sum + surface[4 + 3 * axis] * (value - surface[axis]),
            0,
          );
          if (above > 0) continue;
        }
        taken[point] = 1;
        const stream: readonly number[] = readFluid(pull, law, frame, second, place, surface).map(
          (value, axis) => value - speeds[3 * point + axis],
        );
        const speed: number = Math.sqrt(
          stream[0] * stream[0] + stream[1] * stream[1] + stream[2] * stream[2],
        );
        for (let axis: number = 0; axis < 3; ++axis)
          pulls[3 * point +
            axis] +=
            law.density * (faces * speed * stream[axis] -
            takes * falls[3 * point +
            axis]);
      }
    }
  return pulls;
}
