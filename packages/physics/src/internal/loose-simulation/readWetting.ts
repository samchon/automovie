import { inFluidOutline } from "../influence/inFluidOutline";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseWetting } from "./ILooseWetting";
import { readFluid } from "./readFluid";
import { readLawFrame } from "./readLawFrame";
import { readSurface } from "./readSurface";

/**
 * Find which pieces are in which fluid.
 *
 * A fluid with a surface holds what lies below it. One without a surface holds what is in
 * none of the others.
 *
 * Waves are a plane near each piece.
 *
 * @param places The places at the begin of the step, which decide for its whole length.
 * @param states Thirteen numbers for each rigid body there.
 */
export function readWetting(
  one: ILooseCase,
  places: Float64Array,
  states: Float64Array,
  second: number,
): readonly ILooseWetting[] {
  const { laws, cords, pieces, lengths } = one;
  const wetted: ILooseWetting[] = [];
  const taken: Float64Array = new Float64Array(lengths.length);
  for (const bounded of [true, false])
    for (const [number, law] of laws.entries()) {
      const { law: own, wave } = law;
      if (
        own.type !== "fluid" ||
        own.bounded !== bounded ||
        second < own.during.start ||
        second >= own.during.end
      )
        continue;
      const frame: Float64Array = readLawFrame(
        one,
        law,
        places,
        states,
        second,
      );
      for (const cord of law.matters.filter((matter) => matter < cords.length))
        for (
          let piece: number = cords[cord].start;
          piece < cords[cord].start + cords[cord].pieces;
          ++piece
        ) {
          const middle: readonly number[] = [0, 1, 2].map(
            (axis) => (places[3 * pieces[2 * piece] + axis] + places[3 * pieces[2 * piece + 1] + axis]) / 2,
          );
          const volume = bounded ? own.volume : undefined;
          const bed = volume?.bedY;
          const startY = places[3 * pieces[2 * piece] + 1];
          const endY = places[3 * pieces[2 * piece + 1] + 1];
          if (bed !== undefined && Math.max(startY, endY) < bed) continue;
          if (volume && !inFluidOutline(volume, frame, middle[0], middle[1], middle[2]))
            continue;
          const surface: Float64Array = readSurface(
            wave,
            frame,
            second,
            middle,
          );
          const [a, b]: readonly number[] = [pieces[2 * piece], pieces[2 * piece + 1]].map((
            point,
          ) => [0, 1, 2].reduce((
            sum,
            axis,
          ) =>
            sum + surface[4 + 3 * axis] * (places[3 * point + axis] - surface[axis]), 0));
          const [low, high]: [number, number] = [
            Math.min(a, b),
            Math.max(a, b),
          ];
          const whole: number = !bounded
            ? 1 - taken[piece]
            : high <= 0
              ? 1
              : low >= 0
                ? 0
                : low / (low - high);
          // Intersect the submerged interval with the part above the fixed bed.
          let wet = whole;
          if (bed !== undefined && Math.min(startY, endY) < bed && whole > 0) {
            const crossing = (bed - startY) / (endY - startY);
            const enter = a > 0 ? 1 - whole : 0;
            const leave = b > 0 ? whole : 1;
            wet = startY < bed
              ? leave - Math.max(enter, crossing)
              : Math.min(leave, crossing) - enter;
          }
          const share: number = Math.min(wet, 1 - taken[piece]);
          if (share <= 0) continue;
          taken[piece] += share;
          wetted.push({
            law: number,
            piece,
            share,
            stream: readFluid(law, own, frame, second, middle, surface),
          });
        }
    }
  return wetted;
}
