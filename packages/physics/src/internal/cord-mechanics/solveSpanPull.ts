import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

/**
 * Find the pull with which a loaded chain of straight pieces leaves its first hold.
 *
 * Lengths are shares of the whole chain and forces shares of the whole load. Piece
 * `i` pulls with `(H, A + S_i)`, across and up, where `S_i` is the load before it.
 * The chain reaches its second hold where the gradient of
 * `Σ λ_i (T_i + soft T_i² / 2) − H across − A rise` vanishes, with `T_i` the length
 * of that pull. The sum is convex, so Newton steps that make it fall find its only
 * least value.
 *
 * Its gradient jumps where a piece carries no pull. A least value there means that
 * the other pieces cannot pull that one straight, which is decided before any step.
 *
 * @param shares Unstretched length of each piece over that of the chain. They sum to 1.
 * @param sums Load before each piece over the whole load, from 0 up to 1.
 * @param soft Strain under a pull as great as the whole load.
 * @param across Horizontal distance of the holds over the length of the chain, above 0.
 * @param rise Height of the second hold over the first one, over the same length.
 *   Without `soft` the holds are nearer to each other than the length of the chain.
 * @param work Charged the pieces of the chain before each pass over them.
 */
export function solveSpanPull(
  shares: Float64Array,
  sums: Float64Array,
  soft: number,
  across: number,
  rise: number,
  work?: IAutoMovieWorkObserver,
): solveSpanPull.IPull | solveSpanPull.IFolded {
  const count: number = shares.length;
  let mean: number = 0;
  for (let i: number = 0; i < count; ++i) mean += shares[i]! * sums[i]!;

  let before: number = 0;
  for (let first: number = 0; first < count; ) {
    let own: number = shares[first]!;
    let next: number = first + 1;
    // A load can vanish beside the sum of the others, and both pieces then pull alike.
    while (next < count && sums[next] === sums[first]) own += shares[next++]!;
    const lifted: number = 1 - own - 2 * before + soft * (mean - sums[first]!);
    if (AutoMovieGeometryMath.hypot(across, rise - lifted) <= own)
      return { type: "folded", piece: first };
    before += own;
    first = next;
  }

  // A taut chain is shortened by half the mean square of its slopes against the chord.
  const chord: number = AutoMovieGeometryMath.hypot(across, rise);
  const slack: number = 1 - chord;
  let spread: number = 0;
  for (let i: number = 0; i < count; ++i)
    spread += shares[i]! * (sums[i]! - mean) * (sums[i]! - mean);
  const sag: number = (spread * (across / chord) * (across / chord)) / 2;
  const taut: number = slack > 0 ? Math.sqrt(sag / slack) : Infinity;
  const stretched: number = soft > 0
    ? AutoMovieGeometryMath.pow(sag / soft, 1 / 3)
    : Infinity;
  const start: number = slack > 0
    ? Math.min(taut, stretched)
    : Math.max(-slack / soft, stretched);
  let level: number = start * (across / chord);
  let up: number = start * (rise / chord) - mean;

  let now: Float64Array = new Float64Array(FIELDS);
  let trial: Float64Array = new Float64Array(FIELDS);
  read(now, level, up);
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (missOf(now) <= SETTLED) break;
    const determinant: number = now[XX]! * now[YY]! - now[XY]! * now[XY]!;
    const stepLevel: number = (now[XY]! * now[Y]! - now[YY]! * now[X]!) / determinant;
    const stepUp: number = (now[XY]! * now[X]! - now[XX]! * now[Y]!) / determinant;
    const fall: number = now[X]! * stepLevel + now[Y]! * stepUp;
    // Rounding hides a fall that is smaller than this.
    const noise: number = count * Number.EPSILON * now[SIZE]!;
    let share: number = 1;
    let falls: boolean = false;
    for (let cut: number = 0; cut < CUTS && !falls; ++cut) {
      if (cut > 0) share /= 2;
      read(trial, level + share * stepLevel, up + share * stepUp);
      falls = trial[SUM]! <= now[SUM]! + (share * fall) / 4 + noise;
    }
    if (!falls) break;
    level += share * stepLevel;
    up += share * stepUp;
    [now, trial] = [trial, now];
  }
  const miss: number = missOf(now);
  return { type: "pull", level, up, miss, settles: miss <= SETTLED };

  /** Read the sum, its size, its gradient and its second derivatives in one pass. */
  function read(out: Float64Array, x: number, y: number): void {
    work?.debit("operations", count);
    out.fill(0);
    for (let i: number = 0; i < count; ++i) {
      const share: number = shares[i]!;
      const lift: number = y + sums[i]!;
      const pull: number = AutoMovieGeometryMath.hypot(x, lift);
      const u: number = x / pull;
      const v: number = lift / pull;
      const length: number = share * (1 + soft * pull);
      out[SUM]! += share * pull * (1 + (soft * pull) / 2);
      out[X]! += length * u;
      out[Y]! += length * v;
      out[XX]! += share * ((v * v) / pull + soft);
      out[XY]! -= (share * u * v) / pull;
      out[YY]! += share * ((u * u) / pull + soft);
    }
    out[SIZE] = out[SUM]! + Math.abs(x * across) + Math.abs(y * rise);
    out[SUM]! -= x * across + y * rise;
    out[X]! -= across;
    out[Y]! -= rise;
  }
}

export namespace solveSpanPull {
  /** The pull of the first piece. */
  export interface IPull {
    readonly type: "pull";

    /** Across, over the whole load. */
    readonly level: number;

    /** Up, over the whole load. Negative where the chain leaves its first hold downwards. */
    readonly up: number;

    /** How far the chain ends from its second hold, over its length. */
    readonly miss: number;

    /** Whether that distance counts as none. */
    readonly settles: boolean;
  }

  /** A chain that hangs folded. */
  export interface IFolded {
    readonly type: "folded";

    /** Number of the piece without a pull. */
    readonly piece: number;
  }
}

function missOf(read: Float64Array): number {
  return AutoMovieGeometryMath.hypot(read[X]!, read[Y]!);
}

/** Places in what one pass reads. */
const SUM: number = 0;
const SIZE: number = 1;
const X: number = 2;
const Y: number = 3;
const XX: number = 4;
const XY: number = 5;
const YY: number = 6;
const FIELDS: number = 7;

/**
 * Greatest distance from the second hold that counts as reached, over the length of the
 * chain. It is a tenth of the slack below which a chain counts as taut, so it changes the
 * pull of the tautest admitted one by about a twentieth and its places by less than 0.0003%
 * of its length.
 */
const SETTLED: number = 1e-10;

/** Most Newton steps. It only ends a search that does not settle, which the caller tells. */
const ROUNDS: number = 100;

/** Most trials of one step, down to the precision of the numbers. */
const CUTS: number = 53;
