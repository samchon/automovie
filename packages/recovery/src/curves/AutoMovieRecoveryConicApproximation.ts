import { AutoMovieEngineConstruction } from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieConicApproximation,
  IAutoMovieCubicCriticalParameters,
  IAutoMovieGhoshConicApproximationBalance,
  IAutoMovieGhoshConicApproximationDisplacement,
  IAutoMoviePlanarCurveSource,
  IAutoMovieRegisteredConicArc,
} from "@automovie/interface";

/** Fits positive-weight planar rational quadratics to registered source curves. */
export namespace AutoMovieRecoveryConicApproximation {
  /**
   * Finds critical parameters of four planar Bernstein controls on normalized
   * [0, 1].
   *
   * The returned candidates describe interior stationary, zero-curvature and
   * affine-curvature events. Distinct close roots retain their identities. The
   * caller maps candidates back to its source chart.
   */
  export function cubicCriticalParameters(
    controls: readonly [
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
      Readonly<AutoMovieVector2Tuple>,
    ],
  ): IAutoMovieCubicCriticalParameters {
    const raw: Readonly<AutoMovieVector2Tuple>[] = controls
      .slice(1)
      .map(
        (
          p: Readonly<AutoMovieVector2Tuple>,
          i: number,
        ): Readonly<AutoMovieVector2Tuple> => [
          p[0] - controls[i]![0],
          p[1] - controls[i]![1],
        ],
      );
    const scale: number = Math.max(
      ...raw.flatMap((p: Readonly<AutoMovieVector2Tuple>): number[] => [
        Math.abs(p[0]),
        Math.abs(p[1]),
      ]),
    );
    if (scale === 0)
      return {
        breaks: [],
        zeroCurvature: [],
        affineCritical: [],
        stationary: [],
        collinear: true,
        diagnostics: [
          "Constant cubic: every parameter is stationary; no isolated critical parameters exist.",
        ],
      };
    const edges: Readonly<AutoMovieVector2Tuple>[] = raw.map(
      (p: Readonly<AutoMovieVector2Tuple>): Readonly<AutoMovieVector2Tuple> => [
        p[0] / scale,
        p[1] / scale,
      ],
    );
    const a: Readonly<AutoMovieVector2Tuple> = [
      edges[2]![0] - 2 * edges[1]![0] + edges[0]![0],
      edges[2]![1] - 2 * edges[1]![1] + edges[0]![1],
    ];
    const b: Readonly<AutoMovieVector2Tuple> = [
      3 * (edges[1]![0] - edges[0]![0]),
      3 * (edges[1]![1] - edges[0]![1]),
    ];
    const c: Readonly<AutoMovieVector2Tuple> = [
      3 * edges[0]![0],
      3 * edges[0]![1],
    ];
    function determinant(
      x: Readonly<AutoMovieVector2Tuple>,
      y: Readonly<AutoMovieVector2Tuple>,
    ): number {
      return x[0] * y[1] - x[1] * y[0];
    }
    const d0: number = 2 * determinant(c, b);
    const e0: number = 6 * determinant(c, a);
    const f: number = 12 * determinant(b, a);
    const collinear: boolean = d0 === 0 && e0 === 0 && f === 0;
    const zeroCurvature: number[] = collinear
      ? []
      : AutoMovieEngineConstruction.rootsViewPolynomial([d0, e0, f / 2]);
    const affineCritical: number[] = collinear
      ? []
      : [
          ...new Set([
            ...AutoMovieEngineConstruction.rootsViewPolynomial([e0, f]),
            ...AutoMovieEngineConstruction.rootsViewPolynomial([
              4 * e0 * e0 - 9 * f * d0,
              -f * e0,
              (-f * f) / 2,
            ]),
          ]),
        ].sort((x: number, y: number): number => x - y);

    // A common velocity root is a regularity event even when D is identically
    // zero or touches zero without changing sign. Both components must agree.
    const vx: number[] = [c[0], 2 * b[0], 3 * a[0]];
    const vy: number[] = [c[1], 2 * b[1], 3 * a[1]];
    const primary: number[] = vx.some((v: number): boolean => v !== 0)
      ? vx
      : vy;
    function residual(coefficients: number[], t: number): number {
      return coefficients[0]! + t * (coefficients[1]! + t * coefficients[2]!);
    }
    function allowance(coefficients: number[], t: number): number {
      return (
        64 *
        Number.EPSILON *
        (Math.abs(coefficients[0]!) +
          Math.abs(t * coefficients[1]!) +
          Math.abs(t * t * coefficients[2]!))
      );
    }
    const stationary: number[] = AutoMovieEngineConstruction.rootsViewPolynomial(
      primary,
    ).filter(
      (t: number): boolean =>
        Math.abs(residual(vx, t)) <= allowance(vx, t) &&
        Math.abs(residual(vy, t)) <= allowance(vy, t),
    );
    const diagnostics: string[] = [
      "Critical parameters are binary64 polynomial-root candidates, not certified real-root enclosures; close multiple roots may remain unresolved.",
    ];
    if (collinear)
      diagnostics.push(
        "Curvature numerator is identically zero: regular pieces are collinear and have no isolated curvature roots.",
      );
    if (!collinear && e0 === 0 && f === 0)
      diagnostics.push(
        "Affine curvature is constant on regular intervals; no isolated affine-curvature extrema exist.",
      );
    return {
      breaks: [
        ...new Set([...zeroCurvature, ...affineCritical, ...stationary]),
      ].sort((x: number, y: number): number => x - y),
      zeroCurvature,
      affineCritical,
      stationary,
      collinear,
      diagnostics,
    };
  }

  /**
   * Evaluates saved positive-weight rational Bernstein controls in the
   * millimetre plane. Supply a normalized parameter in [0, 1]. The two endpoint
   * weights are one.
   */
  export function evaluate(
    arc: IAutoMovieRegisteredConicArc,
    u: number,
  ): Readonly<AutoMovieVector2Tuple> {
    const a: number = (1 - u) ** 2;
    const b: number = 2 * arc.weight * u * (1 - u);
    const c: number = u * u;
    const denominator: number = a + b + c;
    return [
      (a * arc.controls[0][0] +
        b * arc.controls[1][0] +
        c * arc.controls[2][0]) /
        denominator,
      (a * arc.controls[0][1] +
        b * arc.controls[1][1] +
        c * arc.controls[2][1]) /
        denominator,
    ];
  }

  /**
   * Returns Euclidean distance in millimetres between two points in the same
   * planar frame.
   */
  export function distance(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): number {
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  }

  /**
   * Returns the signed determinant of two planar vectors. Positive sign records
   * a counter-clockwise turn from the first vector to the second.
   */
  export function cross(
    a: Readonly<AutoMovieVector2Tuple>,
    b: Readonly<AutoMovieVector2Tuple>,
  ): number {
    return a[0] * b[1] - a[1] * b[0];
  }

  /**
   * Checks the increasing source chart and the requested work policy before
   * sampling.
   *
   * Breaks lie strictly inside the chart. Tolerance is positive in millimetres.
   * Arc and depth limits are at least one, with depth at most 52. The result
   * lists violated conditions in evaluation order.
   */
  export function validate(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): string[] {
    const errors: string[] = [];
    if (curve.domain.start >= curve.domain.end)
      errors.push("Source domain must be strictly increasing.");
    if (
      curve.breaks.some(
        (t: number): boolean =>
          t <= curve.domain.start || t >= curve.domain.end,
      )
    )
      errors.push(
        "Every supplied break must lie strictly inside the source domain.",
      );
    if (options.toleranceMm <= 0) errors.push("toleranceMm must be positive.");
    if (
      options.maximumArcs < 1 ||
      options.maximumDepth < 1 ||
      options.maximumDepth > 52
    )
      errors.push(
        "Budgets must be at least one; maximumDepth must not exceed binary64's 52-bit subdivision precision.",
      );
    return errors;
  }

  /**
   * Fits tangent-aligned conics using a sampled radial-displacement criterion.
   *
   * Supply deterministic source callbacks and exact left and right endpoint
   * jets at breaks. The solver subdivides around inflections and inadmissible
   * tangent triangles. A compatible near-flat chart can use a line under the
   * sampled tolerance. Complete covers the supplied chart at the sampled
   * criterion, and exhausted work leaves explicit omitted intervals. An invalid
   * chart or work policy, or a callback failure, refuses the call without
   * arcs.
   */
  export function approximateAhn(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    /*
     * Construct G1 bitangent conics using Ahn's control-triangle subdivision
     * scheme.
     *
     * Basis: Y. J. Ahn, Conic approximation of planar curves, CAD 33 (2001),
     * 867-872, doi:10.1016/S0010-4485(00)00110-X. The public primary abstract and
     * section preview establish endpoint tangent interpolation, positive fullness
     * factor and subdivision into a containing tangent triangle. The inaccessible
     * characterization theorem and its specific error function are NOT reproduced.
     * This explicitly labelled adaptation minimizes a sampled radial-correspondence
     * maximum distance instead: each source point and conic point lie on the same
     * ray from the tangent intersection. Its signed displacement increases with the
     * weight, so bisection balances positive and negative extreme discrepancies.
     *
     * Samples at odd 1/32 intervals validate weights fitted on even intervals.
     * Their distance is an observable discrepancy, never a continuous Hausdorff
     * bound. A complete result only covers the supplied chart within this sampled
     * criterion. Inflections and inadmissible triangles cause bisection; exhausted
     * budgets omit unresolved intervals and return partial. Straight charts
     * admit an explicit collinear quadratic, the conic's degenerate case: exactly
     * collinear to roundoff, or, where the control triangle refuses a chart whose
     * curvature keeps its sign, when its samples advance along its chord within
     * toleranceMm of it (a bend below its coordinates' roundoff, between close
     * inflections, refused at every depth otherwise). Such a primitive's end
     * tangents are its chord's, so G1 holds there only to that tolerance's bend.
     * Source callbacks are borrowed and must be deterministic; callback failures
     * refuse the whole call. Incident endpoint jets request exact
     * right/left limits so supplied breaks preserve genuine source corners without
     * finite-difference displacements.
     */
    const method: string =
      "Ahn 2001 triangle construction / sampled radial-minimax adaptation";
    const diagnostics: string[] = AutoMovieRecoveryConicApproximation.validate(
      curve,
      options,
    );
    let arcs:
      | [IAutoMovieRegisteredConicArc, ...IAutoMovieRegisteredConicArc[]]
      | undefined;
    let queries: number = 0;
    let unresolved: number = 0;
    const reasons: Map<string, number> = new Map();

    /*
     * Assemble evidence without retaining callback closures or observed samples.
     */
    function result(
      status: "complete" | "partial" | "refused",
    ): IAutoMovieConicApproximation.IResult {
      if (status === "refused" || arcs === undefined)
        return {
          method,
          success: false,
          arcs: [],
          diagnostics,
          maximumSampleErrorMm: 0,
          certified: false,
          queries,
        };
      return {
        method,
        success: true,
        type: status,
        arcs,
        diagnostics,
        maximumSampleErrorMm: arcs.reduce(
          (maximum: number, arc: IAutoMovieRegisteredConicArc): number =>
            Math.max(maximum, arc.maximumSampleErrorMm),
          0,
        ),
        certified: false,
        queries,
      };
    }
    if (diagnostics.length !== 0) return result("refused");
    diagnostics.push(
      "Numerical adaptation: Ahn's full characterization theorem/error function was unavailable; radial-correspondence samples do not certify Hausdorff distance or global minimality.",
    );

    /*
     * Reject corrupt observations rather than creating substitute coordinates.
     */
    function observe(
      t: number,
      order?: 1 | 2 | 3,
      side?: "left" | "right",
    ): Readonly<AutoMovieVector2Tuple> {
      ++queries;
      const p: Readonly<AutoMovieVector2Tuple> =
        order === undefined
          ? curve.evaluate(t)
          : curve.derivative(t, order, side);
      // A source evaluator may reuse a scratch tuple. Snapshot the value now so
      // later source queries cannot change observed points or returned controls.
      return [p[0], p[1]];
    }

    /*
     * Source-minus-origin vectors keep determinants translation invariant.
     */
    function minus(
      a: Readonly<AutoMovieVector2Tuple>,
      b: Readonly<AutoMovieVector2Tuple>,
    ): Readonly<AutoMovieVector2Tuple> {
      return [a[0] - b[0], a[1] - b[1]];
    }

    /*
     * A work item retains only source interval, subdivision depth and its cause.
     */
    interface Interval {
      a: number;
      b: number;
      depth: number;
    }

    /*
     * A radial correspondence needs no nearest-point solve during weight search.
     */
    interface Radial {
      u: number;
      apex: number;
      scale: number;
      idealWeight: number;
    }

    /*
     * Attempt one admissible triangle. Undefined requests source subdivision;
     * callback failures throw and are reported at the operation boundary.
     */
    function fit(interval: Interval): IAutoMovieRegisteredConicArc | undefined {
      const points: Readonly<AutoMovieVector2Tuple>[] = [];
      const first: Readonly<AutoMovieVector2Tuple> = observe(
        interval.a,
        1,
        "right",
      );
      const last: Readonly<AutoMovieVector2Tuple> = observe(
        interval.b,
        1,
        "left",
      );
      const firstNorm: number = Math.hypot(...first);
      const lastNorm: number = Math.hypot(...last);
      if (firstNorm === 0 || lastNorm === 0) return undefined;
      let curvatureSign: number = 0;
      for (let i: number = 0; i <= 32; ++i) {
        const t: number = interval.a + (interval.b - interval.a) * (i / 32);
        points.push(observe(t));
        if (i % 4 === 0) {
          const d1: Readonly<AutoMovieVector2Tuple> =
            i === 0 ? first : i === 32 ? last : observe(t, 1);
          const d2: Readonly<AutoMovieVector2Tuple> = observe(
            t,
            2,
            i === 0 ? "right" : i === 32 ? "left" : undefined,
          );
          const turn: number = AutoMovieRecoveryConicApproximation.cross(
            d1,
            d2,
          );
          const endpoint: boolean = i === 0 || i === 32;
          const jerk: Readonly<AutoMovieVector2Tuple> | undefined = endpoint
            ? observe(t, 3, i === 0 ? "right" : "left")
            : undefined;

          // A numerical critical root can leave a one-ulp parameter residual at
          // the endpoint. The jerk term bounds the resulting acceleration error,
          // including a large original parameter origin; source jets stay intact.
          const allowance: number = endpoint
            ? 128 *
              Number.EPSILON *
              Math.hypot(...d1) *
              (Math.hypot(...d2) +
                Math.max(Math.abs(t), curve.domain.end - curve.domain.start) *
                  Math.hypot(...jerk!))
            : 64 *
              Number.EPSILON *
              (Math.abs(d1[0] * d2[1]) + Math.abs(d1[1] * d2[0]));
          if (Math.abs(turn) > allowance) {
            const sign: number = Math.sign(turn);
            if (curvatureSign !== 0 && sign !== curvatureSign) return undefined;
            curvatureSign = sign;
          }
        }
      }
      const p0: Readonly<AutoMovieVector2Tuple> = points[0]!;
      const p2: Readonly<AutoMovieVector2Tuple> = points[32]!;
      const chord: Readonly<AutoMovieVector2Tuple> = minus(p2, p0);
      const chordSquared: number = chord[0] * chord[0] + chord[1] * chord[1];
      const length: number = Math.hypot(...chord);
      if (length === 0) return undefined;
      const determinant: number = AutoMovieRecoveryConicApproximation.cross(
        first,
        last,
      );
      const relativeRoundoff: number = 64 * Number.EPSILON;

      // A conic's degenerate case, the line, within the caller's tolerance:
      // the chart is admitted as the collinear primitive when both endpoint
      // tangents point forward along its chord, its samples advance along the
      // chord, and each lies within toleranceMm of it. It is tried only where
      // the conic construction refuses, so no conic admitted otherwise changes.
      // A chart that bends by less than its coordinates' roundoff, such as a
      // near-flat stretch between two close inflections far from the origin,
      // has samples either side of its chord by roundoff, outside every control
      // triangle at every depth, while its end tangents still differ by more
      // than roundoff; without this it was refused and bisected until the arc
      // budget ran out. The primitive's end tangents are the chord's: they
      // differ from the source's by its bend, which the tolerance bounds through
      // the samples' distance from the chord, not by an angle.
      function straight(): IAutoMovieRegisteredConicArc | undefined {
        if (
          first[0] * chord[0] + first[1] * chord[1] <= 0 ||
          last[0] * chord[0] + last[1] * chord[1] <= 0
        )
          return undefined;
        let previous: number = -Infinity;
        let maximum: number = 0;
        for (const p of points) {
          const offset: Readonly<AutoMovieVector2Tuple> = minus(p, p0);
          const along: number =
            (offset[0] * chord[0] + offset[1] * chord[1]) / chordSquared;
          maximum = Math.max(maximum, Math.abs(AutoMovieRecoveryConicApproximation.cross(offset, chord)) / length);
          if (
            along < previous ||
            along < 0 ||
            along > 1 ||
            maximum > options.toleranceMm
          )
            return undefined;
          previous = along;
        }
        return {
          domain: [interval.a, interval.b],
          controls: [p0, [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], p2],
          weight: 1,
          maximumSampleErrorMm: maximum,
        };
      }

      // Parallel tangents admit a line only when the entire sampled chart and
      // both forward endpoint tangents are collinear to binary64 roundoff, or
      // within the tolerance of its chord (`straight`).
      if (Math.abs(determinant) <= relativeRoundoff * firstNorm * lastNorm) {
        const scale: number = Math.max(
          length,
          ...points.map((p: Readonly<AutoMovieVector2Tuple>): number =>
            AutoMovieRecoveryConicApproximation.distance(p, p0),
          ),
        );
        const allowance: number = relativeRoundoff * scale;
        if (
          first[0] * chord[0] + first[1] * chord[1] <= 0 ||
          last[0] * chord[0] + last[1] * chord[1] <= 0 ||
          Math.abs(AutoMovieRecoveryConicApproximation.cross(first, chord)) >
            relativeRoundoff * firstNorm * length ||
          Math.abs(AutoMovieRecoveryConicApproximation.cross(last, chord)) > relativeRoundoff * lastNorm * length
        )
          return straight();
        let previous: number = -Infinity;
        let maximum: number = 0;
        for (const p of points) {
          const offset: Readonly<AutoMovieVector2Tuple> = minus(p, p0);
          const along: number =
            (offset[0] * chord[0] + offset[1] * chord[1]) / chordSquared;
          maximum = Math.max(maximum, Math.abs(AutoMovieRecoveryConicApproximation.cross(offset, chord)) / length);
          if (along < previous || along < 0 || along > 1 || maximum > allowance)
            return straight();
          previous = along;
        }
        return {
          domain: [interval.a, interval.b],
          controls: [p0, [(p0[0] + p2[0]) / 2, (p0[1] + p2[1]) / 2], p2],
          weight: 1,
          maximumSampleErrorMm: maximum,
        };
      }

      // Endpoint tangents must meet forward from the start and backward from
      // the end, otherwise positive-weight coefficients cannot follow the arc.
      const startScale: number = AutoMovieRecoveryConicApproximation.cross(chord, last) / determinant;
      const endScale: number = AutoMovieRecoveryConicApproximation.cross(chord, first) / determinant;
      if (startScale <= 0 || endScale >= 0) return straight();
      const p1: Readonly<AutoMovieVector2Tuple> = [
        p0[0] + startScale * first[0],
        p0[1] + startScale * first[1],
      ];
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (p1.some((value: number): boolean => Math.abs(value) === Infinity))
        return straight();
      const side: Readonly<AutoMovieVector2Tuple> = minus(p1, p0);
      const area: number = AutoMovieRecoveryConicApproximation.cross(
        side,
        chord,
      );
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (area === 0 || Math.abs(area) === Infinity) return straight();
      const samples: Radial[] = [];
      let previousU: number = 0;
      for (let i: number = 1; i < 32; ++i) {
        const offset: Readonly<AutoMovieVector2Tuple> = minus(points[i]!, p0);
        const b1: number = AutoMovieRecoveryConicApproximation.cross(offset, chord) / area;
        const b2: number = AutoMovieRecoveryConicApproximation.cross(side, offset) / area;
        const b0: number = 1 - b1 - b2;
        if (b0 <= 0 || b1 <= 0 || b2 <= 0) return straight();
        const root0: number = Math.sqrt(b0);
        const root2: number = Math.sqrt(b2);
        const u: number = root2 / (root0 + root2);
        if (u <= previousU) return straight();
        previousU = u;
        const base: Readonly<AutoMovieVector2Tuple> = [
          (b0 * p0[0] + b2 * p2[0]) / (b0 + b2),
          (b0 * p0[1] + b2 * p2[1]) / (b0 + b2),
        ];
        const idealWeight: number = b1 / (2 * root0 * root2);
        if (root0 === 0 || root2 === 0 || idealWeight <= 0) return straight();
        samples.push({
          u,
          apex: b1,
          scale: AutoMovieRecoveryConicApproximation.distance(p1, base),
          idealWeight,
        });
      }

      /*
       * Signed distance along a fixed apex ray is monotone in positive weight.
       */
      function residual(sample: Radial, weight: number): number {
        const middle: number = 2 * weight * sample.u * (1 - sample.u);
        const denominator: number = (1 - sample.u) ** 2 + middle + sample.u ** 2;
        return (middle / denominator - sample.apex) * sample.scale;
      }
      const fitting: Radial[] = samples.filter(
        (_sample: Radial, i: number): boolean => i % 2 === 1,
      );
      let low: number = Math.min(
        ...fitting.map((sample: Radial): number => Math.log(sample.idealWeight)),
      );
      let high: number = Math.max(
        ...fitting.map((sample: Radial): number => Math.log(sample.idealWeight)),
      );
      for (let iteration: number = 0; iteration < 48 && low < high; ++iteration) {
        const middle: number = (low + high) / 2;
        const weight: number = Math.exp(middle);
        let minimum: number = 0;
        let maximum: number = 0;
        for (const sample of fitting) {
          const error: number = residual(sample, weight);
          minimum = Math.min(minimum, error);
          maximum = Math.max(maximum, error);
        }
        if (minimum + maximum > 0) high = middle;
        else low = middle;
      }
      const weight: number = Math.exp((low + high) / 2);
      const maximum: number = samples.reduce(
        (error: number, sample: Radial): number =>
          Math.max(error, Math.abs(residual(sample, weight))),
        0,
      );
      if (weight <= 0) return straight();
      return {
        domain: [interval.a, interval.b],
        controls: [p0, p1, p2],
        weight,
        maximumSampleErrorMm: maximum,
      };
    }

    const boundaries: number[] = [
      curve.domain.start,
      ...new Set(curve.breaks),
      curve.domain.end,
    ].sort((a: number, b: number): number => a - b);
    if (boundaries.length - 1 > options.maximumArcs) {
      diagnostics.push(
        "The supplied source intervals already exceed maximumArcs.",
      );
      return result("refused");
    }
    const pending: Interval[] = [];
    for (let i: number = boundaries.length - 2; i >= 0; --i)
      pending.push({ a: boundaries[i]!, b: boundaries[i + 1]!, depth: 0 });
    let leaves: number = pending.length;
    try {
      while (pending.length !== 0) {
        const interval: Interval = pending.pop()!;
        const arc: IAutoMovieRegisteredConicArc | undefined = fit(interval);
        if (
          arc !== undefined &&
          arc.maximumSampleErrorMm <= options.toleranceMm
        ) {
          if (arcs === undefined) arcs = [arc];
          else arcs.push(arc);
          continue;
        }
        const midpoint: number = (interval.a + interval.b) / 2;
        const reason: string =
          arc === undefined
            ? "inadmissible or nonregular tangent triangle"
            : "held-out radial discrepancy exceeds tolerance";
        if (
          interval.depth >= options.maximumDepth ||
          leaves >= options.maximumArcs ||
          midpoint === interval.a ||
          midpoint === interval.b
        ) {
          ++unresolved;
          reasons.set(reason, (reasons.get(reason) ?? 0) + 1);
          continue;
        }
        ++leaves;
        pending.push({ a: midpoint, b: interval.b, depth: interval.depth + 1 });
        pending.push({ a: interval.a, b: midpoint, depth: interval.depth + 1 });
      }
    } catch (error) {
      diagnostics.push(error instanceof Error ? error.message : String(error));
      return result("refused");
    }
    for (const [reason, count] of reasons)
      diagnostics.push(
        `${count} unresolved source interval(s): ${reason}; subdivision budget exhausted.`,
      );
    return result(unresolved === 0 ? "complete" : "partial");
  }

  /**
   * Fits bitangent conics using sampled equal signed normal extrema.
   *
   * Supply deterministic source observations and explicit smooth-chart
   * boundaries. The solver brackets weight limits, exchanges measured extrema
   * into the fit and checks independently held-out observations. It can extend
   * to a collinear chart with a line. Complete describes the sampled criterion.
   * Unresolved intervals leave a partial result when some arcs qualify. A
   * callback failure refuses the call without arcs.
   */
  export function approximateGhosh(
    curve: IAutoMoviePlanarCurveSource,
    options: IAutoMovieConicApproximation.IOptions,
  ): IAutoMovieConicApproximation.IResult {
    /*
     * Numerically reproduce the endpoint-bitangent equioscillation construction of
     * Ghosh, Petitjean and Vegter, Approximation by Conic Splines (2007), sections
     * 3.2–3.4 and 6, DOI 10.1007/s11786-007-0004-8.
     *
     * Source breaks are hard boundaries: piecewise Hermite input does not acquire
     * the paper's smoothness merely by supplying derivatives. On each smooth chart
     * we sample nonzero curvature and monotone affine curvature, construct the
     * endpoint triple-contact limits of the positive-weight bitangent family, and
     * bisect its weight until refined positive and negative normal extrema balance.
     * Located extrema are exchanged into the fitting nodes; independent held-out
     * nodes then validate the selected coefficient rather than driving its fit.
     * Endpoint bisection then selects an interval meeting the requested tolerance.
     * Unlike the paper's symbolic implementation, this experiment uses finite
     * admission/extremum samples, so neither Hausdorff certification nor global
     * minimum arc count is claimed. Collinear charts are an explicit line
     * extension. A zero-curvature chart endpoint uses the compactified
     * infinite-weight limit only to bracket finite positive weights. This is an
     * explicit numerical boundary extension, not a proof that the paper's theorem
     * admits that endpoint. Source callback failures refuse the whole call and
     * discard all coefficients; sampled mathematical admission failures may leave
     * explicitly partial coverage.
     */
    /*
     * A source point and its Euclidean unit normal, in the caller's frame.
     */
    interface Sample {
      point: Readonly<AutoMovieVector2Tuple>;
      normal: Readonly<AutoMovieVector2Tuple>;
    }

    /*
     * Source and normal expressed in the endpoint tangent triangle.
     */
    interface Coordinate {
      value: readonly number[];
      normal: readonly number[];
    }

    /*
     * A pending chart never crosses a caller-supplied source break.
     */
    interface Interval {
      a: number;
      b: number;
      depth: number;
    }
    const errors: string[] = AutoMovieRecoveryConicApproximation.validate(
      curve,
      options,
    );
    const diagnostics: Set<string> = new Set(errors);
    let arcs:
      | [IAutoMovieRegisteredConicArc, ...IAutoMovieRegisteredConicArc[]]
      | undefined;
    let queries: number = 0;
    let omitted: number = 0;
    let visits: number = 0;
    let sourceFailure: string | undefined;
    const roundoff: number = 128 * Number.EPSILON;

    /*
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
        Math.hypot(...v) * (Math.hypot(...a) + parameterScale * Math.hypot(...j));
      return Math.abs(AutoMovieRecoveryConicApproximation.cross(v, a)) <= roundoff * scale;
    }

    /*
     * Count every source callback and snapshot its observation.
     */
    function point(
      t: number,
      order: 0 | 1 | 2 | 3 | 4 = 0,
      side?: "left" | "right",
    ): Readonly<AutoMovieVector2Tuple> {
      ++queries;
      try {
        const p: Readonly<AutoMovieVector2Tuple> =
          order === 0 ? curve.evaluate(t) : curve.derivative(t, order, side);
        // Callbacks may reuse one mutable scratch tuple between successive queries.
        return [p[0], p[1]];
      } catch (error) {
        sourceFailure = error instanceof Error ? error.message : String(error);
        throw error;
      }
    }

    /*
     * Form a local vector without retaining or modifying the source tuple.
     */
    function subtract(
      a: Readonly<AutoMovieVector2Tuple>,
      b: Readonly<AutoMovieVector2Tuple>,
    ): Readonly<AutoMovieVector2Tuple> {
      return [a[0] - b[0], a[1] - b[1]];
    }

    /*
     * Sample proposition 2.3; this is evidence of admission, not a proof of it.
     */
    function admit(a: number, b: number): "regular" | "line" | string {
      let sign: number = 0;
      let trend: number = 0;
      let previous: number | undefined;
      let previousUncertainty: number = 0;
      let zero: number = 0;
      let boundary: number = 0;
      for (let i: number = 0; i <= 8; ++i) {
        const t: number = a + ((b - a) * i) / 8;
        const side: "left" | "right" | undefined =
          i === 0 ? "right" : i === 8 ? "left" : undefined;
        const v: Readonly<AutoMovieVector2Tuple> = point(t, 1, side);
        const acceleration: Readonly<AutoMovieVector2Tuple> = point(t, 2, side);
        const jerk: Readonly<AutoMovieVector2Tuple> = point(t, 3, side);
        const fourth: Readonly<AutoMovieVector2Tuple> = point(t, 4, side);
        if (Math.hypot(...v) === 0) return "Nonregular source jet.";
        const determinant: number = AutoMovieRecoveryConicApproximation.cross(
          v,
          acceleration,
        );
        const determinantScale: number =
          Math.hypot(...v) * Math.hypot(...acceleration);
        if ((i === 0 || i === 8) && zeroCurvature(t, v, acceleration, jerk)) {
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

        // phi=det(alpha',alpha'')^(1/3); differentiate phi analytically.
        // Combining proposition 2.3 avoids subtraction of two phi derivatives.
        const first: number = AutoMovieRecoveryConicApproximation.cross(
          v,
          jerk,
        );
        const second: number = AutoMovieRecoveryConicApproximation.cross(acceleration, jerk) + AutoMovieRecoveryConicApproximation.cross(v, fourth);
        const phi: number = Math.cbrt(determinant);
        const positiveTerm: number =
          (AutoMovieRecoveryConicApproximation.cross(acceleration, jerk) + second / 3) / phi ** 5;
        const negativeTerm: number = (5 * first * first) / (9 * phi ** 8);
        const curvature: number = positiveTerm - negativeTerm;
        const uncertainty: number =
          roundoff * (Math.abs(positiveTerm) + Math.abs(negativeTerm));
        // phi's powers divide both terms; an overflowing term or difference has
        // no curvature to compare.
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (
          Math.abs(positiveTerm) === Infinity ||
          negativeTerm === Infinity ||
          Math.abs(curvature) === Infinity
        )
          return "Affine curvature overflow.";
        if (previous !== undefined) {
          const difference: number = curvature - previous;
          const threshold: number =
            128 *
              Math.sqrt(Number.EPSILON) *
              Math.max(
                Number.MIN_VALUE,
                Math.abs(curvature),
                Math.abs(previous),
              ) +
            uncertainty +
            previousUncertainty;
          if (Math.abs(difference) > threshold) {
            if (trend !== 0 && Math.sign(difference) !== trend)
              return "Affine curvature is not sample-monotone.";
            trend = Math.sign(difference);
          }
        }
        previous = curvature;
        previousUncertainty = uncertainty;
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

    /*
     * Exact straight input is a declared extension beyond the paper's premise.
     */
    function line(
      a: number,
      b: number,
    ): IAutoMovieRegisteredConicArc | undefined {
      const p: Readonly<AutoMovieVector2Tuple> = point(a);
      const q: Readonly<AutoMovieVector2Tuple> = point(b);
      const chord: Readonly<AutoMovieVector2Tuple> = subtract(q, p);
      const length: number = Math.hypot(...chord);
      if (length === 0) return undefined;
      for (let i: number = 1; i < 16; ++i) {
        const v: Readonly<AutoMovieVector2Tuple> = subtract(
          point(a + ((b - a) * i) / 16),
          p,
        );
        const projection: number =
          (v[0] * chord[0] + v[1] * chord[1]) / length ** 2;
        if (
          Math.abs(AutoMovieRecoveryConicApproximation.cross(chord, v)) / length > roundoff * length ||
          projection < 0 ||
          projection > 1
        )
          return undefined;
      }
      diagnostics.add(
        "Exactly collinear sampled charts use a line extension, outside the paper's nonzero-curvature theorem.",
      );
      return {
        domain: [a, b],
        controls: [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], q],
        weight: 1,
        maximumSampleErrorMm: 0,
      };
    }

    /*
     * Fit the one-parameter bitangent family, never free least-squares controls.
     */
    function fit(a: number, b: number): IAutoMovieRegisteredConicArc | undefined {
      const p: Readonly<AutoMovieVector2Tuple> = point(a);
      const q: Readonly<AutoMovieVector2Tuple> = point(b);
      const v: Readonly<AutoMovieVector2Tuple> = point(a, 1, "right");
      const z: Readonly<AutoMovieVector2Tuple> = point(b, 1, "left");
      const determinant: number = AutoMovieRecoveryConicApproximation.cross(
        v,
        z,
      );
      if (Math.abs(determinant) <= roundoff * Math.hypot(...v) * Math.hypot(...z))
        return undefined;
      const factor: number = AutoMovieRecoveryConicApproximation.cross(subtract(q, p), z) / determinant;
      const corner: Readonly<AutoMovieVector2Tuple> = [
        p[0] + factor * v[0],
        p[1] + factor * v[1],
      ];
      const endDirection: Readonly<AutoMovieVector2Tuple> = subtract(q, corner);
      if (factor <= 0 || endDirection[0] * z[0] + endDirection[1] * z[1] <= 0)
        return undefined;
      const x: Readonly<AutoMovieVector2Tuple> = subtract(corner, p);
      const y: Readonly<AutoMovieVector2Tuple> = subtract(q, p);
      const area: number = AutoMovieRecoveryConicApproximation.cross(x, y);
      if (area === 0) return undefined;

      /*
       * Affine barycentric coordinates are linear, including along a normal.
       */
      function coordinates(sample: Sample): Coordinate {
        const delta: Readonly<AutoMovieVector2Tuple> = subtract(
          sample.point,
          p,
        );
        const l1: number = AutoMovieRecoveryConicApproximation.cross(delta, y) / area;
        const l2: number = AutoMovieRecoveryConicApproximation.cross(x, delta) / area;
        const n1: number = AutoMovieRecoveryConicApproximation.cross(sample.normal, y) / area;
        const n2: number = AutoMovieRecoveryConicApproximation.cross(x, sample.normal) / area;
        return { value: [1 - l1 - l2, l1, l2], normal: [-n1 - n2, n1, n2] };
      }

      /*
       * Source evaluation is cached once across the coefficient bisections.
       */
      function sample(t: number): Coordinate | undefined {
        const position: Readonly<AutoMovieVector2Tuple> = point(t);
        const tangent: Readonly<AutoMovieVector2Tuple> = point(t, 1);
        const speed: number = Math.hypot(...tangent);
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
      const accelerationA: Readonly<AutoMovieVector2Tuple> = point(
        a,
        2,
        "right",
      );
      const accelerationB: Readonly<AutoMovieVector2Tuple> = point(
        b,
        2,
        "left",
      );
      const ka: number = zeroCurvature(
        a,
        v,
        accelerationA,
        point(a, 3, "right"),
      )
        ? 0
        : Math.abs(AutoMovieRecoveryConicApproximation.cross(v, accelerationA)) / Math.hypot(...v) ** 3;
      const kb: number = zeroCurvature(b, z, accelerationB, point(b, 3, "left"))
        ? 0
        : Math.abs(AutoMovieRecoveryConicApproximation.cross(z, accelerationB)) / Math.hypot(...z) ** 3;
      const wa: number = Math.sqrt(
        Math.abs(area) / (2 * ka * Math.hypot(...x) ** 3),
      );
      const wb: number = Math.sqrt(
        Math.abs(area) / (2 * kb * Math.hypot(...endDirection) ** 3),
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
          AutoMovieRecoveryConicApproximation.distance(p, q),
          Math.abs(p[0]),
          Math.abs(p[1]),
          Math.abs(q[0]),
          Math.abs(q[1]),
        );
      const refined: readonly [number, number] | undefined = AutoMovieRecoveryConicApproximation.balanceGhoshApproximation(
        sample,
        [a, b],
        [left, right],
        options.maximumDepth,
        uncertainty,
      );
      if (refined === undefined) return undefined;
      const rho: number = refined[0];
      const weight: number = rho / (1 - rho);
      if (rho === 1 || weight <= 0) return undefined;
      let maximum: number = refined[1];

      // These half-shifted nodes never participate in fitting the weight.
      for (let i: number = 0; i < 64; ++i) {
        const coordinate: Coordinate | undefined = sample(
          a + ((b - a) * (i + 0.5)) / 64,
        );
        const d: number | undefined =
          coordinate === undefined
            ? undefined
            : AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
                coordinate,
                rho,
              );
        if (d === undefined) return undefined;
        maximum = Math.max(maximum, Math.abs(d));
      }
      return {
        domain: [a, b],
        controls: [p, corner, q],
        weight,
        maximumSampleErrorMm: maximum,
      };
    }

    /*
     * Construct an immutable report, with omissions distinct from fit precision.
     */
    function result(): IAutoMovieConicApproximation.IResult {
      const method: string =
        "ghosh-petitjean-vegter-2007-numerical-equioscillation-boundary-extension";
      const complete: boolean = omitted === 0 && errors.length === 0;
      if (arcs === undefined)
        return {
          method,
          success: false,
          arcs: [],
          diagnostics: [...diagnostics],
          maximumSampleErrorMm: 0,
          certified: false,
          queries,
        };
      return {
        method,
        success: true,
        type: complete ? "complete" : "partial",
        arcs,
        diagnostics: [...diagnostics],
        maximumSampleErrorMm: arcs.reduce(
          (value: number, arc: IAutoMovieRegisteredConicArc): number =>
            Math.max(value, arc.maximumSampleErrorMm),
          0,
        ),
        certified: false,
        queries,
      };
    }
    if (errors.length !== 0) return result();
    diagnostics.add(
      "Numerical adaptation: sampled regularity, affine-curvature monotonicity and normal extrema do not certify the paper's smoothness/Hausdorff hypotheses or optimal arc count.",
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
          admission === "regular"
            ? fit(a, b)
            : admission === "line"
              ? line(a, b)
              : undefined;
        if (
          candidate !== undefined &&
          candidate.maximumSampleErrorMm <= options.toleranceMm
        ) {
          if (arcs === undefined) arcs = [candidate];
          else arcs.push(candidate);
          continue;
        }

        // Proposition 3.4 permits endpoint bisection on an admitted affine spiral.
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
            const middle: number = (left + right) / 2;
            candidate = fit(a, middle);
            if (
              candidate !== undefined &&
              candidate.maximumSampleErrorMm <= options.toleranceMm
            ) {
              left = middle;
              accepted = candidate;
            } else right = middle;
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

  /**
   * Balances sampled normal displacement extrema within the supplied weight
   * bracket.
   *
   * The returned pair is compactified weight and refined maximum displacement
   * in millimetres. The finite exchange limit bounds peak-refinement rounds. An
   * invalid normal or unresolved exchange returns undefined.
   */
  export function balanceGhoshApproximation(
    sample: IAutoMovieGhoshConicApproximationBalance.Sample,
    domain: readonly [number, number],
    bounds: readonly [number, number],
    maximumExchanges: number,
    roundoffMm: number,
  ): readonly [number, number] | undefined {
    /*
     * Balance a bitangent conic's signed normal extrema with numerical exchange.
     * Initial source nodes bracket witnessed displacement peaks. Golden-section
     * refinement locates each such peak between nodes, then its source coordinate
     * joins the coefficient bisection and the two signed lobes are rebalanced. This
     * implements the extrema/equioscillation criterion of Ghosh et al. (2007),
     * sections 3.2–3.3 and 6, without treating a fixed grid maximum as a supremum.
     *
     * The returned tuple is [rho, refined maximum displacement in millimetres].
     * Finite peak brackets still do not certify that an arbitrary callback has no
     * unwitnessed extrema; exhausted exchange or an invalid normal returns absent.
     * Source endpoints have displacement zero by exact endpoint interpolation.
     */
    /*
     * A cached source point/normal already expressed in the tangent triangle.
     */
    type Coordinate = IAutoMovieGhoshConicApproximationDisplacement.ICoordinate;

    /*
     * A fitting witness has a source parameter so its neighboring peaks can be
     * bracketed.
     */
    interface Witness {
      t: number;
      coordinate: Coordinate;
    }

    /*
     * One observed normal displacement, signed in the source's orientation.
     */
    interface Observation {
      t: number;
      d: number;
    }
    const cache: Map<number, Coordinate> = new Map();
    const witnesses: Witness[] = [];
    const ratio: number = (Math.sqrt(5) - 1) / 2;
    const goldenIterations: number = Math.ceil(53 / Math.log2(1 / ratio));
    const parameterRoundoff: number =
      128 *
      Number.EPSILON *
      Math.max(Math.abs(domain[0]), Math.abs(domain[1]), domain[1] - domain[0]);

    /*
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

    /*
     * Every candidate uses the same normal graph and triangle-branch admission.
     */
    function observe(t: number, rho: number): number | undefined {
      const value: Coordinate | undefined = coordinate(t);
      return value === undefined
        ? undefined
        : AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
            value,
            rho,
          );
    }

    /*
     * A signed-lobe sum vanishes precisely at the witnessed equioscillation.
     */
    function imbalance(rho: number): readonly [number, number] | undefined {
      let positive: number = 0;
      let negative: number = 0;
      for (const witness of witnesses) {
        const d: number | undefined = AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
          witness.coordinate,
          rho,
        );
        if (d === undefined) return undefined;
        positive = Math.max(positive, d);
        negative = Math.min(negative, d);
      }
      return [positive + negative, Math.max(positive, -negative)];
    }

    /*
     * Refine an observed local absolute maximum without increasing a fixed grid.
     */
    function peak(
      a: Observation,
      center: Observation,
      b: Observation,
      rho: number,
    ): Observation | undefined {
      let left: number = a.t;
      let right: number = b.t;
      let x: number = right - ratio * (right - left);
      let y: number = left + ratio * (right - left);
      let dx: number | undefined = observe(x, rho);
      let dy: number | undefined = observe(y, rho);
      if (dx === undefined || dy === undefined) return undefined;
      let best: Observation = center;
      for (let iteration: number = 0; iteration < goldenIterations; ++iteration) {
        if (Math.abs(dx) > Math.abs(best.d)) best = { t: x, d: dx };
        if (Math.abs(dy) > Math.abs(best.d)) best = { t: y, d: dy };
        if (right - left <= parameterRoundoff) break;
        if (Math.abs(dx) < Math.abs(dy)) {
          left = x;
          x = y;
          dx = dy;
          y = left + ratio * (right - left);
          dy = observe(y, rho);
          if (dy === undefined) return undefined;
        } else {
          right = y;
          y = x;
          dy = dx;
          x = right - ratio * (right - left);
          dx = observe(x, rho);
          if (dx === undefined) return undefined;
        }
      }
      return best;
    }
    for (let i: number = 1; i < 32; ++i) {
      const t: number = domain[0] + ((domain[1] - domain[0]) * i) / 32;
      const value: Coordinate | undefined = coordinate(t);
      if (value === undefined) return undefined;
      witnesses.push({ t, coordinate: value });
    }
    for (let exchange: number = 0; exchange < maximumExchanges; ++exchange) {
      let left: number = bounds[0];
      let right: number = bounds[1];
      const el: readonly [number, number] | undefined = imbalance(left);
      const er: readonly [number, number] | undefined = imbalance(right);
      if (el === undefined || er === undefined) return undefined;
      const numericalConic: boolean = Math.max(el[1], er[1]) <= roundoffMm;
      if (!numericalConic && el[0] * er[0] > 0) return undefined;
      let rho: number = (left + right) / 2;
      for (
        let iteration: number = 0;
        !numericalConic && iteration < 32;
        ++iteration
      ) {
        rho = (left + right) / 2;
        const error: readonly [number, number] | undefined = imbalance(rho);
        if (error === undefined) return undefined;
        if (error[0] * el[0] > 0) left = rho;
        else right = rho;
      }
      const measured: readonly [number, number] | undefined = imbalance(rho);
      if (measured === undefined) return undefined;
      if (measured[1] <= roundoffMm) return [rho, measured[1]];
      witnesses.sort((a: Witness, b: Witness): number => a.t - b.t);
      const observations: Observation[] = [{ t: domain[0], d: 0 }];
      for (const witness of witnesses) {
        const d: number | undefined = AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
          witness.coordinate,
          rho,
        );
        if (d === undefined) return undefined;
        observations.push({ t: witness.t, d });
      }
      observations.push({ t: domain[1], d: 0 });
      let maximum: number = measured[1];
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
          const found: Observation | undefined = peak(
            before,
            middle,
            after,
            rho,
          );
          if (found === undefined) return undefined;
          located.push(found);
          maximum = Math.max(maximum, Math.abs(found.d));
        }
      }
      if (maximum <= measured[1] + roundoffMm) return [rho, maximum];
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

  /**
   * Measures a unique normal intersection with a compactified bitangent conic.
   *
   * The barycentric point and normal belong to the tangent triangle. The normal
   * coordinates have inverse-millimetre units. Compactified weight rho equal to
   * one selects the limit along the triangle edges. A unique qualified
   * intersection returns signed millimetre displacement. Multiple qualified
   * roots or an invalid intersection return undefined.
   */
  export function displaceGhoshApproximation(
    coordinate: IAutoMovieGhoshConicApproximationDisplacement.ICoordinate,
    rho: number,
  ): number | undefined {
    /*
     * Intersect a Euclidean unit normal with a compactified bitangent conic family.
     * The barycentric point and normal use the endpoint tangent triangle; normal
     * coordinates have inverse-millimetre units. For rho=w/(1+w), the implicit
     * conic is (1-rho)^2_l1^2-4_rho^2_l0_l2=0. At rho=1 this is the union of the
     * triangle's two tangent edges, used only as a boundary search limit.
     *
     * A finite normal displacement is returned only for a unique intersection in
     * the positive tangent triangle. Two distinct valid roots remain unsupported; a
     * double algebraic root is one geometric intersection. No shape is emitted.
     */
    const l: readonly number[] = coordinate.value;
    const n: readonly number[] = coordinate.normal;
    const conic: number = (1 - rho) ** 2;
    const triangle: number = 4 * rho ** 2;
    const normalScale: number = Math.max(
      Math.abs(n[0]!),
      Math.abs(n[1]!),
      Math.abs(n[2]!),
    );
    if (normalScale === 0) return undefined;

    // Scale d=L*t so all quadratic coefficients are dimensionless. This keeps
    // coefficient admission unchanged when the caller changes physical units.
    const length: number = 1 / normalScale;
    const m0: number = n[0]! * length;
    const m1: number = n[1]! * length;
    const m2: number = n[2]! * length;
    const a1: number = conic * m1 ** 2;
    const a2: number = triangle * m0 * m2;
    const b1: number = 2 * conic * l[1]! * m1;
    const b2: number = triangle * (l[0]! * m2 + l[2]! * m0);
    const c1: number = conic * l[1]! ** 2;
    const c2: number = triangle * l[0]! * l[2]!;
    const a: number = a1 - a2;
    const b: number = b1 - b2;
    const c: number = c1 - c2;
    const roundoff: number = 128 * Number.EPSILON;
    let roots: number[];
    if (Math.abs(a) <= roundoff * (Math.abs(a1) + Math.abs(a2))) {
      if (Math.abs(b) <= roundoff * (Math.abs(b1) + Math.abs(b2)))
        return Math.abs(c) <= roundoff * (Math.abs(c1) + Math.abs(c2))
          ? 0
          : undefined;
      roots = [-c / b];
    } else {
      const discriminant: number = b * b - 4 * a * c;
      const uncertainty: number = roundoff * (b * b + 4 * Math.abs(a * c));
      if (discriminant < -uncertainty) return undefined;
      if (discriminant <= 0) roots = [-b / (2 * a)];
      else {
        const stable: number =
          -0.5 * (b + (b < 0 ? -1 : 1) * Math.sqrt(discriminant));
        roots = stable === 0 ? [-b / (2 * a)] : [stable / a, c / stable];
      }
    }
    // A vanishing leading coefficient leaves no root to divide out.
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    const valid: number[] = roots.filter(
      (t: number): boolean =>
        Math.abs(t) !== Infinity &&
        l.every((value: number, index: number): boolean => {
          const displacement: number =
            t * (index === 0 ? m0 : index === 1 ? m1 : m2);
          return (
            value + displacement >=
            -roundoff * (1 + Math.abs(value) + Math.abs(displacement))
          );
        }),
    );
    if (valid.length === 2 && valid[0] === valid[1]) valid.pop();
    return valid.length === 1 ? valid[0]! * length : undefined;
  }
}
