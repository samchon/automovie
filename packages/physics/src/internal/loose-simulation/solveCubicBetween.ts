import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Find where a cubic passes 0 between two places on whose way it only rises or only falls.
 *
 * Uses closed-form linear, quadratic, Cardano (1 real root / monotone cubics), or Viète
 * trigonometric (3 real roots) analytic solutions first with one optional Newton polish and
 * certified bracket verification (0 loop iterations), falling back to safeguarded Newton
 * only if extreme coefficient scaling puts the analytic candidate outside the bracket.
 *
 * @param cubic Its coefficients, the lowest power first. Its values at both places differ in sign or vanish at an end.
 * @param within Length of the last step. What is left behind it is about the square of that share of the bend.
 * @reference Press, Teukolsky, Vetterling and Flannery, Numerical Recipes, 3rd edition, 5.6 & 9.4.
 */
export function solveCubicBetween(
  [rest, rise, square, cube]: readonly [number, number, number, number],
  low: number,
  high: number,
  within: number,
): number {
  const valueAt = (x: number): number => rest + x * (rise + x * (square + x * cube));
  const lowValue: number = valueAt(low);
  if (lowValue === 0) return low;
  const highValue: number = valueAt(high);
  if (highValue === 0) return high;
  const above: boolean = lowValue > 0;
  let [from, to]: [number, number] = [low, high];
  let before: number = to - from;
  if (before <= within) return (from + to) / 2;

  const tryCandidate = (raw: number): number | null => {
    const inside: boolean = raw >= low && raw <= high;
    if (!inside) return null;
    let x: number = raw;
    let fx: number = valueAt(x);
    if (fx === 0) return x;
    const dfx: number = rise + x * (2 * square + x * 3 * cube);
    if (dfx !== 0) {
      const polished: number = x - fx / dfx;
      if (polished >= low && polished <= high) {
        const fp: number = valueAt(polished);
        if (Math.abs(fp) <= Math.abs(fx)) {
          x = polished;
          fx = fp;
          if (fx === 0) return x;
        }
      }
    }
    const left: number = Math.max(low, x - within);
    const right: number = Math.min(high, x + within);
    if (valueAt(left) > 0 !== (valueAt(right) > 0)) return x;
    return null;
  };

  if (cube === 0) {
    if (square === 0) {
      if (rise !== 0) {
        const hit: number | null = tryCandidate(-rest / rise);
        if (hit !== null) return hit;
      }
    } else {
      const disc: number = rise * rise - 4 * square * rest;
      if (disc >= 0) {
        const rootD: number = Math.sqrt(disc);
        const q: number = -0.5 * (rise + (rise < 0 ? -rootD : rootD));
        const c1: number | null = q !== 0 ? tryCandidate(q / square) : tryCandidate(-rise / (2 * square));
        if (c1 !== null) return c1;
        if (q !== 0) {
          const c2: number | null = tryCandidate(rest / q);
          if (c2 !== null) return c2;
        }
      }
    }
  } else {
    const b: number = square / cube;
    const c: number = rise / cube;
    const d: number = rest / cube;
    const shift: number = b / 3;
    const p: number = c - b * shift;
    const q: number = d + shift * (2 * shift * shift - c);
    if (Math.abs(p) < 1e100 && Math.abs(q) < 1e100) {
      const halfQ: number = 0.5 * q;
      const thirdP: number = p / 3;
      const disc: number = halfQ * halfQ + thirdP * thirdP * thirdP;
      if (disc >= 0) {
        const s: number = Math.sqrt(disc);
        const u: number = signedCubeRoot(halfQ >= 0 ? -halfQ - s : -halfQ + s);
        const t: number = u === 0 ? 0 : u - thirdP / u;
        const hit: number | null = tryCandidate(t - shift);
        if (hit !== null) return hit;
      } else {
        const rho: number = 2 * Math.sqrt(-thirdP);
        const ratio: number = (3 * q) / (p * rho);
        const clamped: number = ratio < -1 ? -1 : ratio > 1 ? 1 : ratio;
        const theta: number = AutoMovieGeometryMath.acos(clamped) / 3;
        const stepAngle: number = (2 * Math.PI) / 3;
        for (let k: number = 0; k < 3; ++k) {
          const hit: number | null = tryCandidate(
            rho * AutoMovieGeometryMath.cos(theta - k * stepAngle) - shift,
          );
          if (hit !== null) return hit;
        }
      }
    }
  }

  let place: number = (from + to) / 2;
  for (let round: number = 0; round < MAX_ROUNDS; ++round) {
    const value: number = valueAt(place);
    if (value === 0) return place;
    if (value > 0 === above) from = place;
    else to = place;
    if (to - from <= within) return (from + to) / 2;
    const rate: number = rise + place * (2 * square + place * 3 * cube);
    const aimed: number = rate === 0 ? Infinity : place - value / rate;
    const next: number = aimed >= from && aimed <= to && Math.abs(aimed - place) <= before / 2
      ? aimed
      : (from + to) / 2;
    before = Math.abs(next - place);
    place = next;
    if (before <= within) return place;
  }
  return (from + to) / 2;
}

/** Signed real cube root using binary64 `pow` plus one Newton refinement. */
function signedCubeRoot(value: number): number {
  if (value === 0) return 0;
  const abs: number = value < 0 ? -value : value;
  let root: number = AutoMovieGeometryMath.pow(abs, 1 / 3);
  const sq: number = root * root;
  if (sq > 0) root = (2 * root + abs / sq) / 3;
  return value < 0 ? -root : root;
}

/** Maximum safeguarded Newton / bisection rounds (`2^-64 < Number.EPSILON`). */
const MAX_ROUNDS: number = 64;
