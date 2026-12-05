import type { AutoMovieHumanSide } from "@automovie/interface";

import type { Pitch as HumanFingeringPitch } from "./Pitch";
import type { IFingered as IHumanFingeringFingered } from "./IFingered";
import { isBlack } from "./isBlack";
import { weak } from "./weak";
import { onBlack } from "./onBlack";
import { grid } from "./grid";
import { paired } from "./paired";
import { tripled } from "./tripled";

/*
 * The ergonomic model of keyboard fingering of Parncutt, Sloboda, Clarke,
 * Raekallio and Desain (1997, "An ergonomic model of keyboard fingering for
 * melodic fragments", Music Perception 14(4):341-382), ported whole: a
 * melodic fragment's fingering is the sequence of fingers (1 the thumb to 5
 * the little finger) of least summed difficulty under its twelve rules, every
 * consecutive pair within the practical spans of Table 1, consecutive notes on
 * different fingers.
 *
 * The spans are the appendix's three "maximum" matrices (MaxPrac, MaxComf,
 * MaxRel, rows the first finger f, columns the second g, semitones, right
 * hand), each minimum their reflection, Min(f, g) = -Max(g, f). The left hand
 * reads the right hand's tables with every interval's sign reversed (the
 * paper's adaptation for the left hand). Every rule is weighted 1, as the
 * paper fixes its weightings.
 *
 * The least-difficulty fingering is found by dynamic programming over
 * (finger of the previous note, finger of this note), since no rule reads
 * more than three consecutive notes; the paper enumerates every fingering and
 * takes the least, which this finds exactly. Equal costs keep the smaller
 * finger, earliest first, so the result is deterministic.
 */

/**
 * The least-difficulty fingering of a melodic fragment.
 * Parameter side: The hand.
 * Parameter pitches: The fragment's pitches, MIDI note numbers, in order.
 * Returns: Each note's finger, 1 (thumb) to 5, and the summed difficulty;
 * `null` when some consecutive pair of notes no finger pair can span.
 */
export function fingered(
  side: AutoMovieHumanSide,
  pitches: readonly HumanFingeringPitch[],
): IHumanFingeringFingered | null {
  const n: number = pitches.length;
  if (n === 0) return { fingers: [], cost: 0 };
  const sign: number = side === "left" ? -1 : 1;
  const black: boolean[] = pitches.map(isBlack);
  function single(k: number, f: number): number {
    return weak(f) + onBlack(f, k, black);
  }
  if (n === 1) {
    let best: number = 1;
    for (let f: number = 2; f <= 5; ++f)
      if (single(0, f) < single(0, best)) best = f;
    return { fingers: [best], cost: single(0, best) };
  }
  // cost[f][g]: the least difficulty of the notes so far, the previous
  // note on f and this one on g; from[k][f][g] the finger before f.
  let cost: number[][] = grid(Infinity);
  const from: number[][][] = [];
  for (let f: number = 1; f <= 5; ++f)
    for (let g: number = 1; g <= 5; ++g) {
      const pair: number = paired(f, g, 0, sign, pitches, black);
      if (pair === Infinity) continue;
      cost[f]![g] = single(0, f) + single(1, g) + pair;
    }
  from.push(grid(0));
  for (let k: number = 2; k < n; ++k) {
    const next: number[][] = grid(Infinity);
    const back: number[][] = grid(0);
    for (let f: number = 1; f <= 5; ++f)
      for (let g: number = 1; g <= 5; ++g) {
        const pair: number = paired(f, g, k - 1, sign, pitches, black);
        if (pair === Infinity) continue;
        for (let e: number = 1; e <= 5; ++e) {
          const before: number = cost[e]![f]!;
          if (before === Infinity) continue;
          const total: number =
            before + pair + single(k, g) + tripled(e, f, g, k - 2, sign, pitches);
          if (total < next[f]![g]!) {
            next[f]![g] = total;
            back[f]![g] = e;
          }
        }
      }
    cost = next;
    from.push(back);
  }
  let bestF: number = 0;
  let bestG: number = 0;
  for (let f: number = 1; f <= 5; ++f)
    for (let g: number = 1; g <= 5; ++g)
      if (
        cost[f]![g]! < Infinity &&
        (bestF === 0 || cost[f]![g]! < cost[bestF]![bestG]!)
      ) {
        bestF = f;
        bestG = g;
      }
  if (bestF === 0) return null;
  const fingers: number[] = new Array<number>(n).fill(0);
  fingers[n - 1] = bestG;
  fingers[n - 2] = bestF;
  for (let k: number = n - 1; k >= 2; --k)
    fingers[k - 2] = from[k - 1]![fingers[k - 1]!]![fingers[k]!]!;
  return { fingers, cost: cost[bestF]![bestG]! };
}
