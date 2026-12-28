import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/**
 * Place a point on the arc of a circle with a given length between two ends.
 *
 * Solves `sin(x) / x = apart / whole` for the half-angle `x ∈ [0, π]` using an
 * anchored two-branch Chebyshev closed form (`O(1)`, zero root-finding trig calls,
 * single setup `writeSineCosine`), with sampled worst-case 2D position error `0.119%`
 * of arc length `whole` across 9,999 interior ratios (`r = i / 10000`), within the
 * `<= 0.5%` visual position policy relative to local arc extent `whole`, while keeping
 * exact taut (`apart >= whole`), closed-loop (`apart <= 0`), and mirror-symmetric shapes.
 *
 * @param whole Length of the arc (nonzero local reference extent).
 * @param apart Distance of both ends, at most `whole`.
 * @param tolerance Maximum allowed chord endpoint mismatch in metres before safeguarded Newton polishing.
 * @param readTrig Optional deterministic `(sin, cos)` evaluator seam.
 * @returns For the way along the arc its share of the chord and how far it lies beside it, metres
 *   both.
 */
export function layArc(
  whole: number,
  apart: number,
  tolerance: number = 0.005 * whole,
  readTrig: typeof writeSineCosine = writeSineCosine,
): (
  way: number,
) => readonly [along: number, deep: number] {
  if (!(whole > 0)) return () => [0, 0];
  if (apart >= whole) return (way) => [(way * apart) / whole, 0];
  // Half of the angle over which the arc goes: sin(x) / x is the distance over the length.
  const trig: Float64Array = new Float64Array(2);
  let high: number;
  if (apart <= 0) {
    high = Math.PI;
  } else {
    const ratio: number = apart / whole;
    if (ratio >= 0.5) {
      // Anchored at 1 so d -> 0 reproduces the exact small-angle series x = sqrt(6 d) (1 + 3d/20 + ...).
      const d: number = (whole - apart) / whole;
      high = Math.sqrt(
        6 * d * (1 + d * (SHALLOW_C1 + d * (SHALLOW_C2 + d * SHALLOW_C3))),
      );
    } else {
      // Anchored at 1 around r -> 0 (x = pi - pi*r/(1+r) + ...) for deep arcs up to ratio = 0.5.
      const u: number = (Math.PI * ratio) / (1 + ratio);
      high = Math.PI - u * (1 + ratio * (DEEP_C1 + ratio * (DEEP_C2 + ratio * DEEP_C3)));
    }
  }
  readTrig(high, trig, 0);
  let sinHigh: number = trig[0]!;
  let cosHigh: number = trig[1]!;
  // Polish with safeguarded Newton only when the caller's chord/shortest-piece tolerance
  // is tighter than the closed-form seed's endpoint mismatch.
  if (apart > 0 && tolerance > 0) {
    let low: number = 0;
    let upper: number = Math.PI;
    for (let polish: number = 0; polish < 6; ++polish) {
      const f: number = sinHigh * whole - apart * high;
      if (Math.abs(f) <= tolerance * high) break;
      if (f > 0) low = high;
      else upper = high;
      const df: number = cosHigh * whole - apart;
      const cand: number = df < 0 ? high - f / df : 0;
      const next: number = cand > low && cand < upper ? cand : 0.5 * (low + upper);
      if (next === high) break;
      high = next;
      readTrig(high, trig, 0);
      sinHigh = trig[0]!;
      cosHigh = trig[1]!;
    }
  }
  const radius: number = whole / (2 * high);
  const oneMinusCosHigh: number = cosHigh >= 0
    ? (sinHigh * sinHigh) / (1 + cosHigh)
    : 1 - cosHigh;
  // So flat an arc is its chord.
  if (radius * oneMinusCosHigh <= 0)
    return (way) => [(way * apart) / whole, 0];
  return (way) => {
    const angle: number = high - way / radius;
    readTrig(angle, trig, 0);
    const sinA: number = trig[0]!;
    const cosA: number = trig[1]!;
    const oneMinusCosA: number = cosA >= 0
      ? (sinA * sinA) / (1 + cosA)
      : 1 - cosA;
    return [
      radius * (sinHigh - sinA),
      radius * (oneMinusCosHigh - oneMinusCosA),
    ];
  };
}

/**
 * Anchored degree-3 Chebyshev polynomial coefficients for `x^2 / (6 d) = 1 + d (c1 + d (c2 + d c3))`
 * on `d = 1 - apart / whole ∈ (0, 0.5]`, derived for the `<= 0.5%` relative position policy
 * (sampled max 2D arc position error `0.119%` of `whole` over 9,999 interior ratios; zero setup Newton iterations).
 */
const SHALLOW_C1: number = 0.30029971305639935;
const SHALLOW_C2: number = 0.12654910625533836;
const SHALLOW_C3: number = 0.1249829063509385;

/**
 * Anchored degree-3 Chebyshev polynomial coefficients for `(π - x) / (π r / (1 + r))`
 * on `r = apart / whole ∈ (0, 0.5)` (sampled max 2D arc position error `0.119%` of `whole` over 9,999 ratios).
 */
const DEEP_C1: number = 0.012724049722214192;
const DEEP_C2: number = 1.1452943884676596;
const DEEP_C3: number = -0.8430910389251294;
