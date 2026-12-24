import type { ILooseCase } from "./ILooseCase";
import type { ILooseWetting } from "./ILooseWetting";
import { readFluid } from "./readFluid";
import { readMover } from "./readMover";

/**
 * Find which pieces are in which fluid.
 *
 * A fluid with a surface holds what lies below it. One without a surface holds what is in
 * none of the others.
 *
 * @param places The places at the begin of the step, which decide for its whole length.
 */
export function readWetting(
  { laws, movers, cords, pieces, lengths }: ILooseCase,
  places: Float64Array,
  second: number,
): readonly ILooseWetting[] {
  const wetted: ILooseWetting[] = [];
  const taken: Float64Array = new Float64Array(lengths.length);
  for (const bounded of [true, false])
    for (const [number, law] of laws.entries()) {
      const { law: own, mover, own: at } = law;
      if (
        own.type !== "fluid" ||
        own.bounded !== bounded ||
        second < own.during.start ||
        second >= own.during.end
      )
        continue;
      const frame: Float64Array = readMover(movers[mover], at, second, "right");
      for (const cord of law.matters.filter((matter) => matter < cords.length))
        for (
          let piece: number = cords[cord].start;
          piece < cords[cord].start + cords[cord].pieces;
          ++piece
        ) {
          const [a, b]: readonly number[] = [pieces[2 * piece], pieces[2 * piece + 1]].map((
            point,
          ) => [0, 1, 2].reduce((
            sum,
            axis,
          ) =>
            sum + frame[4 + 3 * axis] * (places[3 * point + axis] - frame[axis]), 0));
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
          const share: number = Math.min(whole, 1 - taken[piece]);
          if (share <= 0) continue;
          taken[piece] += share;
          const middle: readonly number[] = [0, 1, 2].map(
            (axis) => (places[3 * pieces[2 * piece] + axis] + places[3 * pieces[2 * piece + 1] + axis]) / 2,
          );
          wetted.push({
            law: number,
            piece,
            share,
            stream: readFluid(law, own, frame, second, middle),
          });
        }
    }
  return wetted;
}
