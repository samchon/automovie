import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";
import type { IAutoMovieConicApproximation } from "../contracts";

import { balanceRecoveryGhoshApproximation } from "./balanceRecoveryGhoshApproximation";
import { crossRecoveryConicDirections } from "./crossRecoveryConicDirections";
import { displaceRecoveryGhoshApproximation } from "./displaceRecoveryGhoshApproximation";
import { measureRecoveryConicDistance } from "./measureRecoveryConicDistance";
import { recoveryConicResult } from "./recoveryConicResult";
import { settleRecoveryConicOptions } from "./settleRecoveryConicOptions";
import { snapshotRecoveryPlanarPoint } from "./snapshotRecoveryPlanarPoint";
import { validateRecoveryConicApproximation } from "./validateRecoveryConicApproximation";

/**
 * Fits bitangent conics using sampled equal signed normal extrema.
 *
 * It reproduces numerically the endpoint-bitangent equioscillation
 * construction of Ghosh, Petitjean and Vegter, Approximation by Conic Splines
 * (2007), sections 3.2-3.4 and 6. Source breaks are hard boundaries, since
 * piecewise Hermite input does not gain the paper's smoothness by supplying
 * derivatives. On each smooth chart it samples nonzero curvature, constructs
 * the endpoint triple-contact limits of the
 * positive-weight bitangent family, and bisects the weight until the refined
 * positive and negative normal extrema balance. Located extrema join the
 * fitting nodes; independent held-out nodes validate the chosen coefficient
 * without driving its fit. A search of the endpoint then takes an interval
 * within the requested tolerance and close to the longest one.
 *
 * Unlike the paper's symbolic implementation, admission and extrema use finite
 * samples, so neither Hausdorff certification nor the global minimum arc
 * count is claimed. The paper asks for monotone affine curvature so that one
 * weight balances the extrema. That is not asked here: a chart without such a
 * weight, or whose measured arc misses the tolerance, is halved. A chart collinear to working precision can take a
 * measured line, an extension of the paper.
 * A zero-curvature chart endpoint uses the compactified infinite-weight limit
 * only to bracket finite positive weights, a numerical boundary extension
 * that does not prove the paper's theorem admits that endpoint.
 *
 * @param curve The planar source; its callbacks are borrowed.
 * @param given The tolerance in millimetres and the arc, depth and query
 *   budgets. One without a meaning is assumed and named.
 * @returns The arcs, or partial coverage where sampled admission failed. A
 *   failing source callback refuses the whole call and discards every
 *   coefficient.
 * @see https://doi.org/10.1007/s11786-007-0004-8
 */
export function approximateRecoveryConicsGhosh(
  curve: IAutoMoviePlanarCurveSource,
  given: IAutoMovieConicApproximation.IOptions,
): IAutoMovieConicApproximation.IResult {
  const { options, assumed } = settleRecoveryConicOptions(given);
  /**
   * A source point and its Euclidean unit normal, in the caller's frame.
   */
  interface Sample {
    point: Readonly<AutoMovieVector2Tuple>;
    normal: Readonly<AutoMovieVector2Tuple>;
  }

  /**
   * Source and normal expressed in the endpoint tangent triangle.
   */
  interface Coordinate {
    value: readonly number[];
    normal: readonly number[];
  }

  /**
   * A pending chart never crosses a caller-supplied source break.
   */
  interface Interval {
    a: number;
    b: number;
    depth: number;
  }
  const errors: string[] = validateRecoveryConicApproximation(curve, options);
  const diagnostics: Set<string> = new Set([...errors, ...assumed]);
  let arcs: IAutoMovieRegisteredConicArc[] | undefined;
  let queries: number = 0;
  let omitted: number = 0;
  let visits: number = 0;
  let sourceFailure: string | undefined;
  const roundoff: number = 128 * Number.EPSILON;

  /**
   * Root-rounding residual admission changes the decision, never the source
   * jet.
   */
  function zeroCurvature(
    t: number,
    v: Readonly<AutoMovieVector2Tuple>,
    a: Readonly<AutoMovieVector2Tuple>,
    j: Readonly<AutoMovieVector2Tuple>,
  ): boolean {
    const width: number = curve.domain.end - curve.domain.start;
    const parameterScale: number = Math.max(width, Math.abs(t));
    const scale: number =
      AutoMovieGeometryMath.hypot(v[0], v[1]) *
      (AutoMovieGeometryMath.hypot(a[0], a[1]) +
        parameterScale * AutoMovieGeometryMath.hypot(j[0], j[1]));
    return Math.abs(crossRecoveryConicDirections(v, a)) <= roundoff * scale;
  }

  /**
   * Count every source callback and snapshot its observation.
   */
  function point(
    t: number,
    order: 0 | 1 | 2 | 3 = 0,
    side?: "left" | "right",
  ): Readonly<AutoMovieVector2Tuple> {
    ++queries;
    try {
      const p: Readonly<AutoMovieVector2Tuple> =
        order === 0 ? curve.evaluate(t) : curve.derivative(t, order, side);
      return snapshotRecoveryPlanarPoint(p);
    } catch (error) {
      sourceFailure = error instanceof Error ? error.message : String(error);
      throw error;
    }
  }

  /**
   * Form a local vector without retaining or modifying the source tuple.
   */
  function subtract(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): Readonly<AutoMovieVector2Tuple> {
    return [a[0] - b[0], a[1] - b[1]];
  }

  /**
   * Sample the sign of the curvature; evidence of admission, not a proof of it.
   */
  function admit(a: number, b: number): "regular" | "line" | string {
    let sign: number = 0;
    let zero: number = 0;
    let boundary: number = 0;
    for (let i: number = 0; i <= 8; ++i) {
      const t: number = a + ((b - a) * i) / 8;
      const side: "left" | "right" | undefined =
        i === 0 ? "right" : i === 8 ? "left" : undefined;
      const v: Readonly<AutoMovieVector2Tuple> = point(t, 1, side);
      const acceleration: Readonly<AutoMovieVector2Tuple> = point(t, 2, side);
      const vNorm: number = AutoMovieGeometryMath.hypot(v[0], v[1]);
      if (vNorm === 0) return "Nonregular source jet.";
      const determinant: number = crossRecoveryConicDirections(v, acceleration);
      const determinantScale: number =
        vNorm * AutoMovieGeometryMath.hypot(acceleration[0], acceleration[1]);
      if (
        (i === 0 ||
        i === 8) &&
        zeroCurvature(t, v, acceleration, point(t, 3, side))
      ) {
        ++boundary;
        ++zero;
        continue;
      }
      if (Math.abs(determinant) <= roundoff * determinantScale) {
        ++zero;
        continue;
      }
      if (sign !== 0 && Math.sign(determinant) !== sign)
        return "Inflection prevents a nonvanishing-curvature chart.";
      sign = Math.sign(determinant);
    }
    if (zero === 9) return "line";
    if (zero !== boundary)
      return "Interior zero curvature prevents a regular chart.";
    if (boundary !== 0)
      diagnostics.add(
        "Numerical boundary extension: a zero-curvature chart endpoint uses the infinite-weight family limit for bracketing only; the paper's nonzero-curvature theorem is not asserted there.",
      );
    return "regular";
  }

  /**
   * A straight cut fitted in 3D and projected into a plane can carry
   * near-zero, noisy second derivatives. Check the geometry directly
   * when the tangent triangle or curvature test cannot resolve a conic.
   * Both the angular roundoff gate and the requested distance gate apply.
   */
  function line(
    a: number,
    b: number,
  ): IAutoMovieRegisteredConicArc | undefined {
    const p: Readonly<AutoMovieVector2Tuple> = point(a);
    const q: Readonly<AutoMovieVector2Tuple> = point(b);
    const chord: Readonly<AutoMovieVector2Tuple> = subtract(q, p);
    const length: number = AutoMovieGeometryMath.hypot(chord[0], chord[1]);
    // Detects arithmetic overflow in the chord length.
    if (length <= 0 || length === Infinity) return undefined;
    const direction: AutoMovieVector2Tuple = [
      chord[0] / length,
      chord[1] / length,
    ];
    let previous: number = 0;
    let maximum: number = 0;
    function forward(t: number, side?: "left" | "right"): boolean {
      const v: Readonly<AutoMovieVector2Tuple> = point(t, 1, side);
      const speed: number = AutoMovieGeometryMath.hypot(v[0], v[1]);
      // Detects arithmetic overflow in the tangent speed.
      return speed < Infinity &&
        v[0] * direction[0] + v[1] * direction[1] > 0 &&
        Math.abs(crossRecoveryConicDirections(direction, v)) <= roundoff * speed;
    }
    if (!forward(a, "right") || !forward(b, "left")) return undefined;
    for (let i: number = 1; i < 16; ++i) {
      const t: number = a + (b - a) * (i / 16);
      const v: Readonly<AutoMovieVector2Tuple> = subtract(point(t), p);
      const projection: number = v[0] * direction[0] + v[1] * direction[1];
      maximum =
        Math.max(maximum, Math.abs(crossRecoveryConicDirections(direction, v)));
      const straight: boolean = projection >= previous && projection <= length &&
        maximum <= roundoff * length && maximum <= options.toleranceMm &&
        forward(t, t === a ? "right" : t === b ? "left" : undefined);
      if (!straight) return undefined;
      previous = projection;
    }
    diagnostics.add(
      "Charts collinear to working precision use a sampled line extension outside the nonzero-curvature theorem.",
    );
    return {
      domain: [a, b],
      controls: [p, [p[0] + chord[0] / 2, p[1] + chord[1] / 2], q],
      weight: 1,
      maximumSampleErrorMm: maximum,
    };
  }

  /**
   * Fit the one-parameter bitangent family, never free least-squares controls.
   */
  function fit(a: number, b: number): IAutoMovieRegisteredConicArc | undefined {
    const p: Readonly<AutoMovieVector2Tuple> = point(a);
    const q: Readonly<AutoMovieVector2Tuple> = point(b);
    const v: Readonly<AutoMovieVector2Tuple> = point(a, 1, "right");
    const z: Readonly<AutoMovieVector2Tuple> = point(b, 1, "left");
    const determinant: number = crossRecoveryConicDirections(v, z);
    const vLen: number = AutoMovieGeometryMath.hypot(v[0], v[1]);
    const zLen: number = AutoMovieGeometryMath.hypot(z[0], z[1]);
    if (Math.abs(determinant) <= roundoff * vLen * zLen) return undefined;
    const factor: number = crossRecoveryConicDirections(subtract(q, p), z) /
      determinant;
    const corner: Readonly<AutoMovieVector2Tuple> = [
      p[0] + factor * v[0],
      p[1] + factor * v[1],
    ];
    const endDirection: Readonly<AutoMovieVector2Tuple> = subtract(q, corner);
    if (factor <= 0 || endDirection[0] * z[0] + endDirection[1] * z[1] <= 0)
      return undefined;
    const x: Readonly<AutoMovieVector2Tuple> = subtract(corner, p);
    const y: Readonly<AutoMovieVector2Tuple> = subtract(q, p);
    const area: number = crossRecoveryConicDirections(x, y);
    if (area === 0) return undefined;

    /**
     * Affine barycentric coordinates are linear, including along a normal.
     */
    function coordinates(sample: Sample): Coordinate {
      const delta: Readonly<AutoMovieVector2Tuple> = subtract(sample.point, p);
      const l1: number = crossRecoveryConicDirections(delta, y) / area;
      const l2: number = crossRecoveryConicDirections(x, delta) / area;
      const n1: number = crossRecoveryConicDirections(sample.normal, y) / area;
      const n2: number = crossRecoveryConicDirections(x, sample.normal) / area;
      return { value: [1 - l1 - l2, l1, l2], normal: [-n1 - n2, n1, n2] };
    }

    /**
     * Source evaluation is cached once across the coefficient bisections.
     */
    function sample(t: number): Coordinate | undefined {
      const position: Readonly<AutoMovieVector2Tuple> = point(t);
      const tangent: Readonly<AutoMovieVector2Tuple> = point(t, 1);
      const speed: number = AutoMovieGeometryMath.hypot(tangent[0], tangent[1]);
      if (speed === 0) return undefined;
      return coordinates({
        point: position,
        normal: [-tangent[1] / speed, tangent[0] / speed],
      });
    }
    // Section 3.1 defines endpoint limits by triple contact. For rational
    // Q=(A,B,E), Q'(0)=2w(B-A), so kappa(0)=|det(B-A,E-A)| /
    // (2w²|B-A|³). Matching each source endpoint curvature gives the exact
    // boundary weights of C_u, without truncating its interior contact range.
    const accelerationA: Readonly<AutoMovieVector2Tuple> = point(a, 2, "right");
    const accelerationB: Readonly<AutoMovieVector2Tuple> = point(b, 2, "left");
    const ka: number = zeroCurvature(a, v, accelerationA, point(a, 3, "right"))
      ? 0
      : Math.abs(crossRecoveryConicDirections(v, accelerationA)) / (vLen * vLen * vLen);
    const kb: number = zeroCurvature(b, z, accelerationB, point(b, 3, "left"))
      ? 0
      : Math.abs(crossRecoveryConicDirections(z, accelerationB)) / (zLen * zLen * zLen);
    const xLen: number = AutoMovieGeometryMath.hypot(x[0], x[1]);
    const endLen: number = AutoMovieGeometryMath.hypot(
      endDirection[0],
      endDirection[1],
    );
    const wa: number = Math.sqrt(
      Math.abs(area) / (2 * ka * xLen * xLen * xLen),
    );
    const wb: number = Math.sqrt(
      Math.abs(area) / (2 * kb * endLen * endLen * endLen),
    );
    // A zero area gives no weight, whether over a positive or a zero
    // curvature term: only a positive weight is admitted.
    if (area === 0 || wa <= 0 || wb <= 0) return undefined;
    const left: number = Math.min(
      wa === Infinity ? 1 : wa / (1 + wa),
      wb === Infinity ? 1 : wb / (1 + wb),
    );
    const right: number = Math.max(
      wa === Infinity ? 1 : wa / (1 + wa),
      wb === Infinity ? 1 : wb / (1 + wb),
    );
    if (left === 1) return undefined;
    // Source-coordinate subtraction and barycentric arithmetic have a finite
    // roundoff floor. It controls extremum-search convergence, never tolerance.
    const uncertainty: number =
      roundoff *
      Math.max(
        measureRecoveryConicDistance(p, q),
        Math.abs(p[0]),
        Math.abs(p[1]),
        Math.abs(q[0]),
        Math.abs(q[1]),
      );
    const refined: ReturnType<typeof balanceRecoveryGhoshApproximation> = balanceRecoveryGhoshApproximation(
      sample,
      { start: a, end: b },
      { lower: left, upper: right },
      options.maximumDepth,
      uncertainty,
      options.toleranceMm,
    );
    if (refined === undefined) return undefined;
    const rho: number = refined.rho;
    const weight: number = rho / (1 - rho);
    if (rho === 1 || weight <= 0) return undefined;
    let maximum: number = refined.maximumSampleErrorMm;

    // Skip held-out verification when the balanced peak already exceeds tolerance
    // and stop early once any held-out node exceeds tolerance; rejected candidates are subdivided.
    if (maximum <= options.toleranceMm) {
      for (let i: number = 0; i < 64; ++i) {
        const coordinate: Coordinate | undefined = sample(
          a + ((b - a) * (i + 0.5)) / 64,
        );
        const d: number | undefined =
          coordinate === undefined
            ? undefined
            : displaceRecoveryGhoshApproximation(coordinate, rho);
        if (d === undefined) return undefined;
        maximum = Math.max(maximum, Math.abs(d));
        if (maximum > options.toleranceMm) break;
      }
    }
    return {
      domain: [a, b],
      controls: [p, corner, q],
      weight,
      maximumSampleErrorMm: maximum,
    };
  }

  /**
   * Construct an immutable report, with omissions distinct from fit precision.
   */
  function result(): IAutoMovieConicApproximation.IResult {
    const method: string =
      "ghosh-petitjean-vegter-2007-numerical-equioscillation-boundary-extension";
    const complete: boolean = omitted === 0 && errors.length === 0;
    return recoveryConicResult(
      method,
      complete ? "complete" : "partial",
      arcs,
      queries,
      diagnostics,
    );
  }
  if (errors.length !== 0) return result();
  diagnostics.add(
    "Numerical adaptation: sampled regularity and normal extrema do not certify the paper's smoothness/Hausdorff hypotheses or optimal arc count.",
  );
  const breaks: number[] = [
    curve.domain.start,
    ...new Set(curve.breaks),
    curve.domain.end,
  ].sort((a: number, b: number): number => a - b);
  const pending: Interval[] = [];
  for (let i: number = breaks.length - 2; i >= 0; --i)
    pending.push({ a: breaks[i]!, b: breaks[i + 1]!, depth: 0 });
  const visitBudget: number =
    (breaks.length + options.maximumArcs) * (options.maximumDepth + 1) * 2;
  try {
    while (pending.length !== 0) {
      if (
        (arcs?.length ?? 0) + omitted >= options.maximumArcs ||
        ++visits > visitBudget
      ) {
        omitted += pending.length;
        diagnostics.add(
          "Arc or admission-work budget exhausted; remaining source domains are omitted.",
        );
        break;
      }
      const interval: Interval = pending.pop()!;
      const { a, b, depth } = interval;
      const admission: string = admit(a, b);
      let candidate: IAutoMovieRegisteredConicArc | undefined =
        admission === "regular" ? fit(a, b) : undefined;
      if (candidate === undefined) candidate = line(a, b);
      if (
        candidate !== undefined &&
        candidate.maximumSampleErrorMm <= options.toleranceMm
      ) {
        if (arcs === undefined) arcs = [candidate];
        else arcs.push(candidate);
        continue;
      }

      // Proposition 3.4 permits endpoint bisection on an affine spiral.
      // A failed numerical candidate is only an upper search bound, never a fit.
      if (admission === "regular" && candidate !== undefined) {
        let left: number = a;
        let right: number = b;
        let accepted: IAutoMovieRegisteredConicArc | undefined;
        for (
          let iteration: number = 0;
          iteration < options.maximumDepth - depth;
          ++iteration
        ) {
          // The error grows with the fifth power of the length, so the last
          // error tells how much longer or shorter the arc may be.
          const growth: number = candidate === undefined
            ? Infinity
            : AutoMovieGeometryMath.pow(
                options.toleranceMm / candidate.maximumSampleErrorMm,
                1 / 5,
              );
          if (
            accepted !== undefined &&
            candidate === accepted &&
            growth <= 1 + LENGTH_SHARE
          )
            break;
          const aimed: number = candidate === undefined
            ? Infinity
            : a + (candidate.domain[1] - a) * growth * (1 - LENGTH_SHARE / 2);
          const end: number = aimed > left && aimed < right
            ? aimed
            : (left + right) / 2;
          if (end <= left || end >= right) break;
          candidate = fit(a, end);
          if (
            candidate !== undefined &&
            candidate.maximumSampleErrorMm <= options.toleranceMm
          ) {
            left = end;
            accepted = candidate;
          } else right = end;
        }
        if (accepted !== undefined) {
          if (arcs === undefined) arcs = [accepted];
          else arcs.push(accepted);
          pending.push({ a: accepted.domain[1], b, depth: depth + 1 });
          continue;
        }
      }
      const middle: number = (a + b) / 2;
      if (depth >= options.maximumDepth || middle === a || middle === b) {
        ++omitted;
        diagnostics.add(
          admission === "regular" || admission === "line"
            ? "Unresolved bitangent triangle, normal intersection or tolerance at subdivision limit."
            : admission,
        );
      } else {
        pending.push(
          { a: middle, b, depth: depth + 1 },
          { a, b: middle, depth: depth + 1 },
        );
      }
    }
  } catch (error) {
    if (sourceFailure === undefined) throw error;
    errors.push(sourceFailure);
    diagnostics.add(`Source callback failure: ${sourceFailure}`);
    arcs = undefined;
    ++omitted;
  }
  return result();
}

/** Share of its length by which an arc may fall short of the longest one. */
const LENGTH_SHARE: number = 0.01;
