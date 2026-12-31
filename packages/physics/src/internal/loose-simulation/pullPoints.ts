import type { IAutoMovieMotionInterval } from "@automovie/interface";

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
 * @param passes Takes how fast the fluid that holds a point goes by, where somebody asks.
 * @returns Metres per second squared, three numbers for each point of the request.
 */
export function pullPoints(
  one: ILooseCase,
  { points }: ILooseLag,
  places: Float64Array,
  speeds: Float64Array,
  second: number,
  side: "left" | "right",
  passes: Float64Array | null = null,
): Float64Array {
  const { props: { gravity }, laws, owners } = one;
  const falls: Float64Array = new Float64Array(places.length);
  const gx: number = gravity.x;
  const gy: number = gravity.y;
  const gz: number = gravity.z;
  for (let i: number = 0; i < points.length; ++i) {
    const base: number = 3 * points[i]!.point;
    falls[base] = gx;
    falls[base + 1] = gy;
    falls[base + 2] = gz;
  }
  let hasField: boolean = false;
  let hasFluid: boolean = false;
  for (let i: number = 0; i < laws.length; ++i) {
    const { law } = laws[i]!;
    if (!pullsAt(law.during, second, side)) continue;
    if (law.type === "field") hasField = true;
    else if (law.type === "fluid") hasFluid = true;
  }
  if (!hasField && !hasFluid) return falls;

  const still: Float64Array = EMPTY_SPEEDS;
  if (hasField) {
    for (let i: number = 0; i < laws.length; ++i) {
      const pull: ILooseLaw = laws[i]!;
      const { law, matters } = pull;
      if (law.type !== "field" || !pullsAt(law.during, second, side)) continue;
      const frame: Float64Array = readLawFrame(one, pull, places, still, second, side);
      for (let j: number = 0; j < points.length; ++j) {
        const point: number = points[j]!.point;
        if (!matters.includes(owners[point]!)) continue;
        const base: number = 3 * point;
        const more: readonly number[] = readAcceleration(
          law,
          second,
          frame,
          places.subarray(base, base + 3),
          0,
          side,
        );
        falls[base] += more[0]!;
        falls[base + 1] += more[1]!;
        falls[base + 2] += more[2]!;
      }
    }
  }
  if (!hasFluid) return falls;
  const pulls: Float64Array = falls.slice();
  /** Whether a fluid holds a point already. */
  const taken: Uint8Array = new Uint8Array(owners.length);
  const place: [number, number, number] = [0, 0, 0];
  for (const bounded of [true, false])
    for (let i: number = 0; i < laws.length; ++i) {
      const pull: ILooseLaw = laws[i]!;
      const { law, wave, matters } = pull;
      if (law.type !== "fluid" || law.bounded !== bounded || !pullsAt(law.during, second, side))
        continue;
      const frame: Float64Array = readLawFrame(
        one,
        pull,
        places,
        still,
        second,
        side,
      );
      for (let j: number = 0; j < points.length; ++j) {
        const { point, takes, faces } = points[j]!;
        if (taken[point] === 1 || !matters.includes(owners[point]!)) continue;
        const base: number = 3 * point;
        const px: number = places[base]!;
        const py: number = places[base + 1]!;
        const pz: number = places[base + 2]!;
        if (bounded && law.volume && (
          (law.volume.bedY !== undefined && py < law.volume.bedY) ||
          !inFluidOutline(law.volume, frame, px, py, pz)
        )) continue;
        place[0] = px;
        place[1] = py;
        place[2] = pz;
        // Wetting and drag use the same displaced particle at this point.
        const surface = readSurface(wave, frame, second, place);
        if (bounded) {
          const above: number =
            surface[4]! * (px - surface[0]!) +
            surface[7]! * (py - surface[1]!) +
            surface[10]! * (pz - surface[2]!);
          if (above > 0) continue;
        }
        taken[point] = 1;
        const fluid: readonly number[] = readFluid(pull, law, frame, second, place, surface, side);
        const sx: number = fluid[0]! - speeds[base]!;
        const sy: number = fluid[1]! - speeds[base + 1]!;
        const sz: number = fluid[2]! - speeds[base + 2]!;
        if (passes !== null) {
          passes[base] = sx;
          passes[base + 1] = sy;
          passes[base + 2] = sz;
        }
        const speed: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
        const density: number = law.density;
        pulls[base] += density * (faces * speed * sx - takes * falls[base]!);
        pulls[base + 1] += density * (faces * speed * sy - takes * falls[base + 1]!);
        pulls[base + 2] += density * (faces * speed * sz - takes * falls[base + 2]!);
      }
    }
  return pulls;
}

/** Whether something pulls right behind a second, or right before it. */
function pullsAt(
  { start, end }: IAutoMovieMotionInterval,
  second: number,
  side: "left" | "right",
): boolean {
  return side === "right"
    ? second >= start && second < end
    : second > start && second <= end;
}

const EMPTY_SPEEDS: Float64Array = new Float64Array(0);
