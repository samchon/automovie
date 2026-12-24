import { AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";

import type { ISeparationBreach } from "./ISeparationBreach";
import type { ISeparationMotion } from "./ISeparationMotion";

/**
 * Prove that every pair of a set keeps its gap throughout an interval, or find
 * where each failing pair comes closest.
 *
 * A signed separation changes by no more than the pair's points travel
 * towards each other, so over a span with the excesses `a` and `b` at its ends
 * and the travel `L` it never falls below `(a + b - L) / 2`. That is the
 * margin test of hpp-core (`humanoid-path-planner/hpp-core@bc815168`,
 * BSD-2-Clause, `src/continuous-validation/body-pair-collision.cc:70-128`),
 * which also holds while a pair overlaps. A span that its bound does not clear
 * is halved. A pair already found below its gap is searched on only where the
 * bound leaves room for something worse.
 *
 * @param slack Metres that a proof may leave a pair short of its gap, above
 *   zero. It also bounds how far a reported distance lies above the least.
 * @param excludes Leaves a pair out, such as a declared contact.
 * @returns The closest instant of each failing pair, in the order of the set.
 *   None is a proof for the whole interval.
 */
export function certifySeparation(
  set: Separation.ISeparationSet,
  motion: ISeparationMotion,
  slack: number,
  excludes?: (pair: Separation.ISeparationPair) => boolean,
): ISeparationBreach[] {
  const out: Separation.ISeparation = Separation.createSeparation();
  /** Greatest distance of each pair's two parts from their roots, at the start. */
  const spread: Float64Array = new Float64Array(2 * set.pairs.length);
  const start: readonly Float64Array[] = motion.place(motion.from);
  for (const [i, { first, second }] of set.pairs.entries())
    if (first.body !== second.body) {
      spread[2 * i] = outer(first);
      spread[2 * i + 1] = outer(second);
    }
  function outer({ body, index, reach }: Separation.ISeparationPart): number {
    const placed: Float64Array = start[body]!;
    return reach +
      Math.hypot(placed[7 * index]! - placed[0]!, placed[7 * index + 1]! - placed[1]!, placed[7 * index + 2]! - placed[2]!);
  }
  const whole: readonly ISeparationMotion.ITravel[] = motion.travel(
    motion.from,
    motion.to,
  );

  /** The travel of a pair's points towards each other. */
  function approach(
    pair: number,
    travel: readonly ISeparationMotion.ITravel[],
  ): number {
    const { first, second } = set.pairs[pair]!;
    let sum: number = 0;
    for (const [side, { body, index, reach }] of [first, second].entries()) {
      const { bones, metres, radians }: ISeparationMotion.ITravel = travel[body]!;
      sum += bones[2 * index]! + arc(bones[2 * index + 1]!, reach);
      if (first.body === second.body) continue;
      // The part can stand farther from its root later than at the start.
      sum +=
        metres + arc(radians, spread[2 * pair + side]! + whole[body]!.bones[2 * index]!);
    }
    return sum;
  }

  const bands: Float64Array = Float64Array.from(set.pairs, (_, pair) =>
    approach(pair, whole),
  );
  // A pair farther apart than it can travel keeps its gap.
  const open: number[] = set.near(start, bands, excludes);
  if (open.length === 0) return [];
  const worst: Map<number, ISeparationBreach & { readonly excess: number }> = new Map();
  function measure(time: number, pairs: readonly number[]): number[] {
    const placements: readonly Float64Array[] = motion.place(time);
    return pairs.map((pair) => {
      set.read(pair, placements, out);
      const excess: number = out.distance - set.pairs[pair]!.gap;
      const found = worst.get(pair);
      if (excess < -slack && (found === undefined || excess < found.excess))
        worst.set(pair, { pair, time, distance: out.distance, excess });
      return excess;
    });
  }
  const stack: ISpan[] = [
    {
      from: motion.from,
      to: motion.to,
      pairs: open,
      first: measure(motion.from, open),
      last: measure(motion.to, open),
    },
  ];
  while (stack.length > 0) {
    const { from, to, pairs, first, last }: ISpan = stack.pop()!;
    const travel: readonly ISeparationMotion.ITravel[] = motion.travel(
      from,
      to,
    );
    const kept: number[] = pairs.map((_, i) => i).filter((i) =>
      (first[i]! + last[i]! - approach(pairs[i]!, travel)) / 2 < (worst.get(pairs[i]!)?.excess ?? 0) - slack);
    if (kept.length === 0) continue;
    const middle: number = from + (to - from) / 2;
    if (middle <= from || middle >= to)
      throw new RangeError(`The bodies still travel between ${from} s and ${to} s, which leave no instant between them. Split an interval at a jump.`);
    const list: number[] = kept.map((i) => pairs[i]!);
    const between: number[] = measure(middle, list);
    stack.push(
      {
        from: middle,
        to,
        pairs: list,
        first: between,
        last: kept.map((i) => last[i]!),
      },
      {
        from,
        to: middle,
        pairs: list,
        first: kept.map((i) => first[i]!),
        last: between,
      },
    );
  }
  return [...worst.values()].sort((a, b) => a.pair - b.pair).map(
    ({ pair, time, distance }) => ({ pair, time, distance }),
  );
}

interface ISpan {
  readonly from: number;
  readonly to: number;
  /** The open pairs, and their excess over the gap at both ends. */
  readonly pairs: readonly number[];
  readonly first: readonly number[];
  readonly last: readonly number[];
}

/** The path of a point that far from an axis. A floor that stays still has no end. */
function arc(radians: number, radius: number): number {
  return radians > 0 ? radians * radius : 0;
}
