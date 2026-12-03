import type { AutoMovieHumanSide } from "@automovie/interface";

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
export namespace HumanFingering {
  /* A note's pitch, a MIDI note number. */
  export type Pitch = number;

  /*
   * The least-difficulty fingering of a melodic fragment.
   * Parameter side: The hand.
   * Parameter pitches: The fragment's pitches, MIDI note numbers, in order.
   * Returns: Each note's finger, 1 (thumb) to 5, and the summed difficulty;
   * `null` when some consecutive pair of notes no finger pair can span.
   */
  export function fingered(
    side: AutoMovieHumanSide,
    pitches: readonly Pitch[],
  ): IFingered | null {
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

  /*
   * Rules 1-3 (Stretch, Small-Span, Large-Span) on one interval played f then
   * g, right hand, the paper's Table 2; Infinity outside the practical span.
   */
  export function spans(f: number, g: number, interval: number): number {
    if (
      f === g ||
      interval > max(HumanFingering.MAX_PRAC, f, g) ||
      interval < min(HumanFingering.MAX_PRAC, f, g)
    )
      return Infinity;
    return spanPoints(f, g, interval);
  }

  /* A fragment's fingering and its difficulty. */
  export interface IFingered {
    /* Each note's finger, 1 (thumb) to 5 (little finger). */
    fingers: number[];
    /* The summed difficulty, the rules' points. */
    cost: number;
  }

  /* MaxPrac(f, g), semitones, right hand (appendix). */
  export const MAX_PRAC: readonly (readonly number[])[] = [
    [0, 10, 12, 14, 15],
    [5, 0, 5, 7, 10],
    [4, -1, 0, 4, 7],
    [3, -1, -1, 0, 5],
    [1, -2, -1, -1, 0],
  ];

  /* MaxComf(f, g), semitones, right hand (appendix). */
  export const MAX_COMF: readonly (readonly number[])[] = [
    [0, 8, 10, 12, 13],
    [3, 0, 3, 5, 8],
    [2, -1, 0, 2, 5],
    [1, -1, -1, 0, 3],
    [-1, -2, -1, -1, 0],
  ];

  /* MaxRel(f, g), semitones, right hand (appendix). */
  export const MAX_REL: readonly (readonly number[])[] = [
    [0, 5, 7, 9, 10],
    [-1, 0, 2, 4, 6],
    [-3, -1, 0, 2, 4],
    [-5, -3, -1, 0, 2],
    [-7, -5, -3, -1, 0],
  ];
}

/* Whether a pitch is a black key's: C#, D#, F#, G# or A#. */
function isBlack(pitch: HumanFingering.Pitch): boolean {
  const c: number = ((pitch % 12) + 12) % 12;
  return c === 1 || c === 3 || c === 6 || c === 8 || c === 10;
}

function max(table: readonly (readonly number[])[], f: number, g: number): number {
  return table[f - 1]![g - 1]!;
}
function min(table: readonly (readonly number[])[], f: number, g: number): number {
  return -table[g - 1]![f - 1]!;
}

/*
 * Rules 1-3, 8, 9 and 12 on two consecutive notes k and k + 1 played f then
 * g; Infinity outside the practical span or on one finger.
 */
function paired(
  f: number,
  g: number,
  k: number,
  sign: number,
  pitches: readonly number[],
  black: readonly boolean[],
): number {
  if (f === g) return Infinity;
  const i: number = sign * (pitches[k + 1]! - pitches[k]!);
  if (i > max(HumanFingering.MAX_PRAC, f, g) || i < min(HumanFingering.MAX_PRAC, f, g))
    return Infinity;
  const thumb: boolean = f === 1 || g === 1;
  let points: number = spanPoints(f, g, i);
  // 8. Three-to-Four.
  if (f === 3 && g === 4) points += 1;
  // 9. Four-on-Black: 3 and 4 in either order, 3 on white and 4 on black.
  if ((f === 3 && g === 4) || (f === 4 && g === 3)) {
    const three: boolean = f === 3 ? black[k]! : black[k + 1]!;
    const four: boolean = f === 4 ? black[k]! : black[k + 1]!;
    if (!three && four) points += 1;
  }
  // 12. Thumb-Passing: the thumb passes under a finger, or a finger over the
  // thumb, where the fingers' order runs against the pitches'.
  if (thumb && (g - f) * i < 0) {
    if (black[k] === black[k + 1]) points += 1;
    else {
      const lower: number = pitches[k]! < pitches[k + 1]! ? k : k + 1;
      const upper: number = lower === k ? k + 1 : k;
      const lowerFinger: number = lower === k ? f : g;
      const upperFinger: number = upper === k ? f : g;
      if (!black[lower] && lowerFinger !== 1 && black[upper] && upperFinger === 1)
        points += 3;
    }
  }
  return points;
}

/* Rules 1-3 on an interval i played f then g, inside the practical span. */
function spanPoints(f: number, g: number, i: number): number {
  let points: number = 0;
  // 1. Stretch.
  const maxComf: number = max(HumanFingering.MAX_COMF, f, g);
  const minComf: number = min(HumanFingering.MAX_COMF, f, g);
  if (i > maxComf) points += 2 * (i - maxComf);
  if (i < minComf) points += 2 * (minComf - i);
  // 2. Small-Span and 3. Large-Span, one point a semitone with the thumb and
  // two without (interchanged when f > g, which leaves their sum unchanged).
  const maxRel: number = max(HumanFingering.MAX_REL, f, g);
  const minRel: number = min(HumanFingering.MAX_REL, f, g);
  const rate: number = f === 1 || g === 1 ? 1 : 2;
  if (i < minRel) points += rate * (minRel - i);
  if (i > maxRel) points += rate * (i - maxRel);
  return points;
}

/* Rules 4, 5 and 7 on notes k, k + 1, k + 2 played e, f, g. */
function tripled(
  e: number,
  f: number,
  g: number,
  k: number,
  sign: number,
  pitches: readonly number[],
): number {
  let points: number = 0;
  const i: number = sign * (pitches[k + 2]! - pitches[k]!);
  const maxComf: number = max(HumanFingering.MAX_COMF, e, g);
  const minComf: number = min(HumanFingering.MAX_COMF, e, g);
  if (i > maxComf || i < minComf) {
    // 4. Position-Change-Count: a full change where the thumb pivots between
    // the two pitches past the practical span, else a half change.
    const between: boolean =
      (pitches[k + 1]! - pitches[k]!) * (pitches[k + 2]! - pitches[k + 1]!) > 0;
    const full: boolean =
      f === 1 &&
      between &&
      (i > max(HumanFingering.MAX_PRAC, e, g) || i < min(HumanFingering.MAX_PRAC, e, g));
    points += full ? 2 : 1;
    // 5. Position-Change-Size.
    points += i > maxComf ? i - maxComf : minComf - i;
  } else if (pitches[k] === pitches[k + 2] && e !== g)
    // Changing fingers on a repeated note with one intervening note: a half
    // change of zero size.
    points += 1;
  // 7. Three-Four-Five.
  if (e >= 3 && f >= 3 && g >= 3 && e !== f && f !== g && e !== g) points += 1;
  return points;
}

/* 6. Weak-Finger. */
function weak(f: number): number {
  return f === 4 || f === 5 ? 1 : 0;
}

/* 10. Thumb-on-Black and 11. Five-on-Black on note k. */
function onBlack(f: number, k: number, black: readonly boolean[]): number {
  if (!black[k]) return 0;
  const before: boolean | undefined = k > 0 ? black[k - 1] : undefined;
  const after: boolean | undefined = k + 1 < black.length
    ? black[k + 1]
    : undefined;
  if (f === 1)
    return 1 + (before === false ? 2 : 0) + (after === false ? 2 : 0);
  if (f === 5) return (before === false ? 2 : 0) + (after === false ? 2 : 0);
  return 0;
}

function grid(value: number): number[][] {
  return Array.from({ length: 6 }, (): number[] =>
    new Array<number>(6).fill(value),
  );
}
