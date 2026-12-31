import { SPARE } from "../free-flight/SPARE";
import type { ISplitGap } from "./ISplitGap";
import { sizeTimes } from "./sizeTimes";

/**
 * Bound how far the push of a stream on a whole solid can differ between two near states.
 *
 * With the speed `u` against the stream, the areas `S` in the axes `R` of the solid and its spin `w` against the fluid the push is
 * `-(k |S Rᵀ u| + c) u + l w x u`.
 *
 * The part of the change that goes with `c` is a loss, and so is that with `k` where the greatest area is at most
 * `3 + 2√2 = 5.82` times the least: by the inequality of Kantorovich no direction gains then. Beyond that, what a direction gains
 * is at most `S_max / 2 - 3 S_min / 2` times `k |u|`. A lift takes no power from the speed that it turns.
 *
 * It rises with each size that it is given, so greatest sizes over a time bound it at every second of that.
 *
 * @param speed Greatest size of `u` in the state that is read, metres per second.
 * @param apart How far `u` differs through the place and through the speeds.
 * @param spin Greatest size of `w` in the state that is read, radians per second.
 * @param swings How far `w` differs through the place and through the speeds.
 * @param turn How far the axes of the solid turn.
 * @param shown Square metres along each of its axes.
 * @param isLoss Whether the state moves nothing but the solid, and no factor is below 0.
 * @returns The greatest push in the state that is read, in that at its speeds in the other place, and in both, newtons, and how far
 *   it differs.
 * @reference Kantorovich, Functional analysis and applied mathematics, 1948: `|u| |H u| <= (q + 1/q) (u H u) / 2` for a symmetric `H`
 *   whose greatest value is `q²` times its least.
 */
export function dragGap(
  { drag, slow, lift }: { readonly drag: number; readonly slow: number; readonly lift: number },
  speed: number,
  apart: { readonly placed: number; readonly sped: number },
  spin: number,
  swings: { readonly placed: number; readonly sped: number },
  turn: number,
  shown: readonly [number, number, number],
  isLoss: boolean,
): { readonly read: number; readonly greatest: number; readonly change: ISplitGap } {
  const [widest, least]: readonly number[] = [Math.max(...shown), Math.min(...shown)];
  const [middle, whirl]: readonly number[] = [
    (speed + apart.placed) * (1 + SPARE),
    (spin + swings.placed) * (1 + SPARE),
  ];
  const most: number = (middle! + apart.sped) * (1 + SPARE);
  /** Size of the push at a speed and a spin. */
  const push = (fast: number, round: number): number => (
    sizeTimes(sizeTimes(drag, widest!), sizeTimes(fast, fast)) + sizeTimes(slow, fast) + sizeTimes(lift, sizeTimes(round, fast))
  ) * (1 + SPARE);
  /** Change of the area that is shown times the speed. */
  const through: number = sizeTimes(widest!, (apart.placed + sizeTimes(turn, speed)) * (1 + SPARE));
  const placed: number = (
    sizeTimes(drag, (sizeTimes(sizeTimes(widest!, middle!), apart.placed) + sizeTimes(through, speed)) * (1 + SPARE)) +
    sizeTimes(slow, apart.placed) +
    sizeTimes(lift, (sizeTimes(swings.placed, middle!) + sizeTimes(spin, apart.placed)) * (1 + SPARE))
  ) * (1 + SPARE);
  const turned: number = sizeTimes(lift, sizeTimes(swings.sped, most)) * (1 + SPARE);
  const sped: number = (
    sizeTimes(2 * sizeTimes(drag, widest!), sizeTimes(most, apart.sped)) +
    sizeTimes(slow, apart.sped) +
    turned +
    sizeTimes(lift, sizeTimes(whirl!, apart.sped))
  ) * (1 + SPARE);
  const gains: number = widest! <= ROUND * least! ? 0 : Math.max(0, (widest! / 2) * (1 + SPARE) - 1.5 * least!);
  const driven: number = isLoss
    ? Math.min(sped, (sizeTimes(sizeTimes(drag, gains), sizeTimes(most, apart.sped)) + turned) * (1 + SPARE))
    : sped;
  return {
    read: push(speed, spin),
    greatest: push(most, (whirl! + swings.sped) * (1 + SPARE)),
    change: { placed, sped, driven },
  };
}

/** Greatest ratio of the areas at which a push against the stream is a loss in every direction, below `3 + 2√2`. */
const ROUND: number = 5.8;
