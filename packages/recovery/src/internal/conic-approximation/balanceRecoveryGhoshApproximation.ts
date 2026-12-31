import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCurveDomain,
  IAutoMovieRootSearch,
} from "@automovie/interface";
import type {
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
} from "../contracts";

import { displaceRecoveryGhoshApproximation } from "./displaceRecoveryGhoshApproximation";

/**
 * Balances sampled normal displacement extrema within a weight bracket.
 *
 * Initial source nodes bracket the witnessed displacement peaks.
 * Brent refinement locates each peak between nodes. Its source
 * coordinate then joins the search of the weight, and the two signed lobes
 * are balanced again. This is the extrema and equioscillation criterion of
 * Ghosh et al. (2007), sections 3.2-3.3 and 6, without taking a fixed grid's
 * maximum for the supremum. Finite peak brackets still cannot certify that an
 * arbitrary callback has no unwitnessed extrema. Source endpoints have zero
 * displacement by exact endpoint interpolation.
 *
 * @reference [Ghosh, Petitjean and Vegter, Approximation by Conic Splines](https://www.math.rug.nl/~gert/documents/2007/approximation-by-conics.pdf) uses the signed normal displacement of a bitangent arc.
 *
 * @param sample The source point and normal at a parameter.
 * @param domain The chart's parameter interval.
 * @param bounds The weight bracket.
 * @param maximumExchanges The exchange budget.
 * @param roundoffMm The coordinates' roundoff in millimetres.
 * @returns Weight and maximum measured displacement, or `undefined` when
 *   the exchanges run out or a normal is invalid.
 */
export function balanceRecoveryGhoshApproximation(
  sample: IAutoMovieGhoshConicApproximationBalance.Sample,
  domain: IAutoMovieCurveDomain,
  bounds: IAutoMovieGhoshConicApproximationBalance.IWeightBracket,
  maximumExchanges: number,
  roundoffMm: number,
  toleranceMm?: number,
): IAutoMovieGhoshConicApproximationBalance.IValue | undefined {
  if (
    domain.start >= domain.end ||
    bounds.lower < 0 || bounds.upper > 1 || bounds.lower > bounds.upper ||
    roundoffMm < 0 || maximumExchanges < 1 ||
    !Number.isSafeInteger(maximumExchanges)
  )
    return undefined;
  const width: number = domain.end - domain.start;
  // Opposite endpoints may overflow the width before any witness is sampled.
  if (width === Infinity) return undefined;
  /**
   * A cached source point/normal already expressed in the tangent triangle.
   */
  type Coordinate = IAutoMovieGhoshConicApproximationDisplacement.ICoordinate;

  /**
   * A fitting witness has a source parameter so its neighboring peaks can be
   * bracketed.
   */
  interface Witness {
    t: number;
    coordinate: Coordinate;
  }

  /**
   * One observed normal displacement, signed in the source's orientation.
   */
  interface Observation {
    t: number;
    d: number;
  }
  const cache: Map<number, Coordinate> = new Map();
  const witnesses: Witness[] = [];
  // Golden complement `(3 - sqrt(5)) / 2` for Brent's parabolic-golden fallback.
  const goldenComplement: number = (3 - Math.sqrt(5)) / 2;
  // Around a peak the height falls with the square of the distance, so
  // binary64 resolves it as soon as the place is known to half its 52 bits.
  const peakSqrtEps: number = Math.sqrt(Number.EPSILON);
  const goldenIterations: number = Math.ceil(
    (26 * Math.LN2) / AutoMovieGeometryMath.log(1 / (1 - goldenComplement)),
  );
  const parameterRoundoff: number =
    128 *
    Number.EPSILON *
    Math.max(Math.abs(domain.start), Math.abs(domain.end), width);

  /**
   * Reuse deterministic borrowed callbacks, retaining only call-local
   * snapshots.
   */
  function coordinate(t: number): Coordinate | undefined {
    const existing: Coordinate | undefined = cache.get(t);
    if (existing !== undefined) return existing;
    const value: Coordinate | undefined = sample(t);
    if (value !== undefined) cache.set(t, value);
    return value;
  }

  /**
   * Every candidate uses the same normal graph and triangle-branch admission.
   */
  function observe(t: number, rho: number): number | undefined {
    const value: Coordinate | undefined = coordinate(t);
    return value === undefined
      ? undefined
      : displaceRecoveryGhoshApproximation(value, rho);
  }

  /**
   * A signed-lobe sum vanishes precisely at the witnessed equioscillation.
   */
  function imbalance(rho: number): ILobeBalance | undefined {
    let positive: number = 0;
    let negative: number = 0;
    for (const witness of witnesses) {
      const d: number | undefined = displaceRecoveryGhoshApproximation(
        witness.coordinate,
        rho,
      );
      if (d === undefined) return undefined;
      positive = Math.max(positive, d);
      negative = Math.min(negative, d);
    }
    return {
      signedSum: positive + negative,
      maximum: Math.max(positive, -negative),
    };
  }

  /**
   * Refine an observed local absolute maximum via Brent's parabolic-golden search
   * without increasing a fixed grid.
   *
   * @reference R. P. Brent, Algorithms for Minimization without Derivatives, 1973, ch. 5
   */
  function peak(
    a: Observation,
    center: Observation,
    b: Observation,
    rho: number,
  ): Observation | undefined {
    let left: number = a.t;
    let right: number = b.t;
    let x: number = center.t;
    let dx: number = center.d;
    let fx: number = Math.abs(dx);
    let w: number = x;
    let fw: number = fx;
    let v: number = x;
    let fv: number = fx;
    let e: number = 0;
    let d: number = 0;
    for (let iteration: number = 0; iteration < goldenIterations; ++iteration) {
      const mid: number = 0.5 * (left + right);
      const tol1: number = peakSqrtEps * Math.abs(x) + parameterRoundoff;
      const tol2: number = 2 * tol1;
      if (Math.abs(x - mid) <= tol2 - 0.5 * (right - left)) break;

      let useGolden: boolean = true;
      if (Math.abs(e) > tol1) {
        const r: number = (x - w) * (fx - fv);
        let q: number = (x - v) * (fx - fw);
        let p: number = (x - v) * q - (x - w) * r;
        q = 2 * (q - r);
        if (q > 0) p = -p;
        else q = -q;
        const prevE: number = e;
        e = d;
        // Accept parabolic step if it stays strictly inside (left, right) and shrinks step by >= 2x.
        if (
          Math.abs(p) < Math.abs(0.5 * q * prevE) &&
          p > q * (left - x) &&
          p < q * (right - x)
        ) {
          d = p / q;
          const trial: number = x + d;
          if (trial - left < tol2 || right - trial < tol2) {
            d = x < mid ? tol1 : -tol1;
          }
          useGolden = false;
        }
      }
      if (useGolden) {
        e = x < mid ? right - x : left - x;
        d = goldenComplement * e;
      }
      const u: number =
        Math.abs(d) >= tol1 ? x + d : x + (d >= 0 ? tol1 : -tol1);
      const du: number | undefined = observe(u, rho);
      if (du === undefined) return undefined;
      const fu: number = Math.abs(du);
      if (fu > fx) {
        if (u < x) right = x;
        else left = x;
        v = w;
        fv = fw;
        w = x;
        fw = fx;
        x = u;
        dx = du;
        fx = fu;
      } else {
        if (u < x) left = u;
        else right = u;
        if (fu >= fw || w === x) {
          v = w;
          fv = fw;
          w = u;
          fw = fu;
        } else if (fu >= fv || v === x || v === w) {
          v = u;
          fv = fu;
        }
      }
    }
    return { t: x, d: dx };
  }
  // Five dyadic splits give the initial 31 interior witnesses. This is a
  // sampling policy, with no claim to bound the error between witnesses.
  for (let i: number = 1; i < 32; ++i) {
    const t: number = domain.start + width * (i / 32);
    if (t <= (witnesses.at(-1)?.t ?? domain.start) || t >= domain.end)
      return undefined;
    const value: Coordinate | undefined = coordinate(t);
    if (value === undefined) return undefined;
    witnesses.push({ t, coordinate: value });
  }
  for (let exchange: number = 0; exchange < maximumExchanges; ++exchange) {
    const el: ILobeBalance | undefined = imbalance(bounds.lower);
    const er: ILobeBalance | undefined = imbalance(bounds.upper);
    if (el === undefined || er === undefined) return undefined;
    let rho: number = (bounds.lower + bounds.upper) / 2;
    if (Math.max(el.maximum, er.maximum) > roundoffMm) {
      if (Math.sign(el.signedSum) * Math.sign(er.signedSum) > 0)
        return undefined;
      const rhoTolerance: number =
        toleranceMm !== undefined
          ? Math.max(Number.EPSILON, Math.min(1e-8, toleranceMm / 1000))
          : Math.max(Number.EPSILON, Math.min(1e-10, roundoffMm / 10));
      const found: IAutoMovieRootSearch["value"] = AutoMovieGeometryMath.bracketedRootSearch(
        (at: number): number | null => imbalance(at)?.signedSum ?? null,
        bounds.lower,
        bounds.upper,
        rhoTolerance,
      ).value;
      if (typeof found === "number") rho = found;
      else if (found.type === "limit") rho = found.at;
      else return undefined;
    }
    const measured: ILobeBalance | undefined = imbalance(rho);
    if (measured === undefined) return undefined;
    if (measured.maximum <= roundoffMm)
      return { rho, maximumSampleErrorMm: measured.maximum };
    witnesses.sort((a: Witness, b: Witness): number => a.t - b.t);
    const observations: Observation[] = [{ t: domain.start, d: 0 }];
    for (const witness of witnesses) {
      const d: number | undefined = displaceRecoveryGhoshApproximation(
        witness.coordinate,
        rho,
      );
      if (d === undefined) return undefined;
      observations.push({ t: witness.t, d });
    }
    observations.push({ t: domain.end, d: 0 });
    let maximum: number = measured.maximum;
    const located: Observation[] = [];
    for (let i: number = 1; i + 1 < observations.length; ++i) {
      const before: Observation = observations[i - 1]!;
      const middle: Observation = observations[i]!;
      const after: Observation = observations[i + 1]!;
      if (
        Math.abs(middle.d) >= Math.abs(before.d) &&
        Math.abs(middle.d) >= Math.abs(after.d) &&
        (Math.abs(middle.d) > Math.abs(before.d) ||
          Math.abs(middle.d) > Math.abs(after.d))
      ) {
        const found: Observation | undefined = peak(before, middle, after, rho);
        if (found === undefined) return undefined;
        located.push(found);
        maximum = Math.max(maximum, Math.abs(found.d));
      }
    }
    if (maximum <= measured.maximum + roundoffMm)
      return { rho, maximumSampleErrorMm: maximum };
    let added: boolean = false;
    for (const found of located) {
      if (witnesses.some((witness: Witness): boolean => witness.t === found.t))
        continue;
      const value: Coordinate | undefined = coordinate(found.t);
      if (value === undefined) return undefined;
      witnesses.push({ t: found.t, coordinate: value });
      added = true;
    }
    if (!added) return undefined;
  }
  return undefined;
}

/** Signed extrema balance and maximum absolute displacement in millimetres. */
interface ILobeBalance {
  signedSum: number;
  maximum: number;
}
