import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryCurveMath64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import { settleRecoveryInput } from "../operation-settings/settleRecoveryInput";

/**
 * Fits a millimetre polyline within tolerance and a span budget.
 *
 * Supply at least two points for an open path or three for a closed path. Omit
 * a repeated closing point and keep neighbours distinct. Declared corners use
 * independent tangents.
 *
 * Each span starts from a least-squares fit at the given parameterization. It is
 * then moved towards the points by tangent distance minimization until it is
 * within tolerance, no step lowers the sum of squares, or a step moves the curve
 * by less than the distance it still lacks. The span is divided in the last two
 * cases. A two-point span may exceed tolerance. The bound covers correspondence
 * to source chords. The observer receives accepted spans immediately, even
 * before a later failure.
 */
export function fitRecoveryBezierPolyline(
  input: IAutoMoviePolylineFitInput,
  observeCorrespondence?: (
    span: number,
    first: number,
    last: number,
    parameters: readonly number[],
  ) => void,
): IAutoMovieResult<
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided,
  IAutoMoviePolylineFit | null
> {
  return settleRecoveryInput(
    input,
    ["toleranceMm", "maxSpans"],
    (settled: IAutoMoviePolylineFitInput): ReturnType<typeof fit> =>
      fit(settled, observeCorrespondence),
  );
}

function fit(
  input: IAutoMoviePolylineFitInput,
  observeCorrespondence: Parameters<typeof fitRecoveryBezierPolyline>[1],
): IAutoMovieResult<
  IAutoMoviePolylineFit,
  IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided,
  IAutoMoviePolylineFit | null
> {
  function refuse(
    path: string,
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A representable ordered millimetre polyline within the declared span budget.",
      reason,
      "Correct the named observation, corner or fit budget before retrying the path.",
    );
  }
  const n: number = input.pointsMm.length;
  if (n < (input.closed ? 3 : 2))
    return refuse("$input.pointsMm", n, "Fitting needs ordered physical observations");
  for (const [index, corner] of input.corners.entries())
    if (corner < 0 || corner >= n)
      return refuse(`$input.corners[${index}]`, corner, "Corner index does not address an observation");
  const source: AutoMovieVector3Tuple[] = input.pointsMm.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [...p],
  );
  const points: AutoMovieVector3Tuple[] = input.closed
    ? [...source, source[0]!]
    : source;
  const cumulative: number[] = [0];
  // The chord that ends at each point: its length, and itself as a cubic from index 1 on.
  const lengths: number[] = [0];
  const chords: AutoMovieBernsteinPolynomial64[] = [[]];
  for (let i: number = 1; i < points.length; i++) {
    const length: number = distance(points[i - 1]!, points[i]!);
    const total: number = cumulative[i - 1]! + length;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (length <= 0 || total === Infinity || total <= cumulative[i - 1]!)
      return refuse(
        `$input.pointsMm[${i % n}]`, { lengthMm: length, cumulativeMm: total },
        "Adjacent observations collapse or physical length is unresolved",
      );
    cumulative.push(total);
    lengths.push(length);
    chords.push(
      AutoMovieGeometryBernsteinAlgebra64.elevate([points[i - 1]!, points[i]!], 3),
    );
  }
  const knots: Set<number> = new Set([0, points.length - 1]);
  for (const corner of input.corners) knots.add(corner);
  if (input.closed && knots.size === 2) {
    const half: number = cumulative[cumulative.length - 1]! / 2;
    let split: number = 1;
    while (split < n - 1 && cumulative[split]! < half) split++;
    knots.add(split);
  }
  const ordered: number[] = [...knots].sort(
    (a: number, b: number): number => a - b,
  );
  const declared: Set<number> = new Set(input.corners);
  const spans: AutoMovieCubicBezierControls3[] = [];
  const widths: number[] = [];
  let sampleMaximumMm: number = 0,
    polylineUpperEstimateMm: number = 0;
  let handleFallbacks: number = 0;
  let retainedThrough: number = 0;
  function value(complete: boolean): IAutoMoviePolylineFit {
    return {
      curve: {
        type: "cubicBezier",
        name: input.name,
        closed: complete && input.closed,
        unit: "mm",
        phaseUnit: "mm",
        phaseIntervals: widths,
        spans,
      },
      sampleMaximumMm,
      polylineUpperEstimateMm,
      toleranceMet: complete && polylineUpperEstimateMm <= input.toleranceMm,
      observationsPerSpan: (complete ? n : retainedThrough + 1) / spans.length,
      handleFallbacks,
    };
  }
  function retain(
    failure: IAutoMovieResult.IFailure<
      null,
      IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided
    >,
  ): IAutoMovieResult.IFailure<
    IAutoMoviePolylineFit | null,
    IAutoMovieRecoveryError.IAdmission | IAutoMovieRecoveryError.IUndecided
  > {
    return { ...failure, value: spans.length === 0 ? null : value(false) };
  }
  function tangent(at: number): AutoMovieVector3Tuple | null {
    if (!input.closed && at === 0)
      return unit(AutoMovieGeometryCurveMath64.sub(points[1]!, points[0]!));
    if (!input.closed && at === n - 1)
      return unit(AutoMovieGeometryCurveMath64.sub(points[n - 1]!, points[n - 2]!));
    return unit(
      AutoMovieGeometryCurveMath64.sub(
        source[(at + 1) % n]!,
        source[(at + n - 1) % n]!,
      ),
    );
  }
  const work: IFitWorkItem[] = [];
  for (let k: number = ordered.length - 2; k >= 0; k--) {
    const first: number = ordered[k]!,
      last: number = ordered[k + 1]!;
    const left: AutoMovieVector3Tuple | null = declared.has(first % n)
      ? unit(
          AutoMovieGeometryCurveMath64.sub(points[first + 1]!, points[first]!),
        )
      : tangent(first);
    const right: AutoMovieVector3Tuple | null = declared.has(last % n)
      ? unit(AutoMovieGeometryCurveMath64.sub(points[last - 1]!, points[last]!))
      : tangent(last % n);
    if (left === null || right === null) {
      const index: number = (left === null ? first : last) % n;
      return refuse(
        `$input.pointsMm[${index}]`,
        points[index],
        "Observation tangent is unresolved",
      );
    }
    work.push({
      first,
      last,
      left,
      right: declared.has(last % n)
        ? right
        : AutoMovieGeometryCurveMath64.scale(right, -1),
    });
  }
  while (work.length > 0) {
    if (spans.length + work.length > input.maxSpans)
      return retain(
        undecidedRecoveryFinding(
          "$input.maxSpans",
          {
            termination: "exhausted",
            residual: polylineUpperEstimateMm,
            bound: input.toleranceMm,
            required: spans.length + work.length,
            limit: input.maxSpans,
            unit: "spans",
          },
          "A fitted cubic curve within the declared span budget.",
          "Fitted span budget exhausted",
          "Increase maxSpans or relax toleranceMm before retrying the path.",
        ),
      );
    const job: (typeof work)[number] = work.pop()!;
    const p: AutoMovieVector3Tuple[] = points.slice(job.first, job.last + 1);
    const u: number[] = [0];
    for (let i: number = 1; i < p.length; i++)
      u.push(
        u[i - 1]! +
          lengths[job.first + i]! **
            (input.parameterization === "chord" ? 1 : 0.5),
      );
    const total: number = u[u.length - 1]!;
    for (let i: number = 1; i < u.length; i++) u[i] = u[i]! / total;
    if (!u.every((x: number, i: number): boolean => i === 0 || x > u[i - 1]!))
      return retain(refuse(`$input.pointsMm[${job.first}]`, { first: job.first, last: job.last }, "Fitting parameter intervals are not representable"));
    const arc: number = cumulative[job.last]! - cumulative[job.first]!;
    const weights: number[] = p.map(
      (_: AutoMovieVector3Tuple, i: number): number =>
        ((i > 0 ? lengths[job.first + i]! : 0) +
          (i + 1 < p.length ? lengths[job.first + i + 1]! : 0)) /
        (2 * arc),
    );
    const solved: ISolveResult = solve(p, u, weights, job.left, job.right);
    let controls: AutoMovieBernsteinPolynomial64 = solved.controls;
    if (solved.fallback) handleFallbacks++;
    const places: AutoMovieVector3Tuple[] = locate(controls, u);
    const initial: IFitErrors | null = error(p, u, controls, places, chords, job.first);
    if (initial === null)
      return retain(refuse(`$input.pointsMm[${job.first}]`, { first: job.first, last: job.last }, "Curve fitting arithmetic is unresolved"));
    let errors: IFitErrors = initial;
    let parameters: readonly number[] = u;
    // A first fit within the tolerance needs no state to improve from.
    let current: IFitState | null =
      errors.bound > input.toleranceMm
        ? {
            u,
            controls,
            derivative: AutoMovieGeometryBernsteinAlgebra64.tangent(controls),
            places,
            cost: cost(p, weights, places),
            motion: Infinity,
          }
        : null;
    while (current !== null && errors.bound > input.toleranceMm) {
      const next: IFitState | null = improve(
        p,
        weights,
        job.left,
        job.right,
        current,
      );
      if (next === null) break;
      current = next;
      const nextErrors: IFitErrors | null = error(p, next.u, next.controls, next.places, chords, job.first);
      if (nextErrors === null)
        return retain(refuse(`$input.pointsMm[${job.first}]`, { first: job.first, last: job.last }, "Curve fitting arithmetic is unresolved"));
      // The sum of squares falls in every round, the largest error need not.
      if (nextErrors.bound < errors.bound) {
        parameters = next.u;
        controls = next.controls;
        errors = nextErrors;
      }
      // The steps of a converging fit shrink. Once one step is shorter than the distance
      // still missing, the span would need as many small steps as it takes to walk that
      // distance, or can never get there. Dividing it is cheaper and equally exact.
      if (next.motion < nextErrors.bound - input.toleranceMm) break;
    }
    if (errors.bound <= input.toleranceMm || p.length === 2) {
      observeCorrespondence?.(
        spans.length,
        job.first,
        job.last,
        parameters.slice(),
      );
      // A cubic fit carries exactly four Bernstein controls.
      spans.push([controls[0]!, controls[1]!, controls[2]!, controls[3]!]);
      retainedThrough = job.last;
      widths.push(cumulative[job.last]! - cumulative[job.first]!);
      sampleMaximumMm = Math.max(sampleMaximumMm, errors.sample);
      polylineUpperEstimateMm = Math.max(
        polylineUpperEstimateMm,
        errors.bound,
      );
    } else {
      const split: number =
        job.first + Math.max(1, Math.min(p.length - 2, errors.split));
      let center: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.sub(
        points[split + 1]!,
        points[split - 1]!,
      );
      if (AutoMovieGeometryMath.norm(center) === 0)
        center =
          AutoMovieGeometryCurveMath64.sub(points[split]!, points[split - 1]!);
      const direction: AutoMovieVector3Tuple | null = unit(center);
      if (direction === null)
        return retain(refuse(`$input.pointsMm[${split}]`, points[split], "Observation tangent is unresolved"));
      work.push({
        first: split,
        last: job.last,
        left: direction,
        right: job.right,
      });
      work.push({
        first: job.first,
        last: split,
        left: job.left,
        right: AutoMovieGeometryCurveMath64.scale(direction, -1),
      });
    }
  }
  return { success: true, value: value(true) };
}

/**
 * Solve arclength-weighted two-handle normal equations in the physical chart,
 * following Schneider's tangent-constrained adaptive fit. The local weighted
 * solve and the Bernstein chord estimate govern this implementation.
 *
 * @reference [Graphics Gems](https://github.com/erich666/GraphicsGems): the fit of two
 * handles along fixed tangents
 */
function solve(
  p: AutoMovieVector3Tuple[],
  u: readonly number[],
  weights: number[],
  left: AutoMovieVector3Tuple,
  right: AutoMovieVector3Tuple,
): ISolveResult {
  const start: AutoMovieVector3Tuple = p[0]!,
    end: AutoMovieVector3Tuple = p[p.length - 1]!;
  let aa: number = 0,
    ab: number = 0,
    bb: number = 0,
    ax: number = 0,
    bx: number = 0;
  for (let i: number = 0; i < p.length; i++) {
    const t: number = u[i]!,
      s: number = 1 - t;
    const a: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.scale(
      left,
      3 * t * s * s,
    ),
      b: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.scale(
        right,
        3 * t * t * s,
      );
    const residual: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.sub(
      p[i]!,
      AutoMovieGeometryCurveMath64.add(
        AutoMovieGeometryCurveMath64.scale(start, s * s * s + 3 * t * s * s),
        AutoMovieGeometryCurveMath64.scale(end, t * t * t + 3 * t * t * s),
      ),
    );
    const weight: number = weights[i]!;
    aa += weight * dot(a, a);
    ab += weight * dot(a, b);
    bb += weight * dot(b, b);
    ax += weight * dot(a, residual);
    bx += weight * dot(b, residual);
  }
  const determinant: number = aa * bb - ab * ab;
  let alpha: number = (ax * bb - bx * ab) / determinant,
    beta: number = (bx * aa - ax * ab) / determinant;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  const fallback: boolean =
    determinant <= 64 * Number.EPSILON * aa * bb ||
    alpha <= 0 ||
    beta <= 0 ||
    alpha + beta === Infinity;
  if (fallback) {
    alpha = distance(start, end) / 3;
    beta = alpha;
  }
  return {
    controls: [
      start,
      AutoMovieGeometryCurveMath64.add(
        start,
        AutoMovieGeometryCurveMath64.scale(left, alpha),
      ),
      AutoMovieGeometryCurveMath64.add(
        end,
        AutoMovieGeometryCurveMath64.scale(right, beta),
      ),
      end,
    ],
    fallback,
  };
}

/**
 * One Gauss-Newton step on the two handle lengths, or null when no part of the
 * step lowers the weighted sum of squares.
 *
 * Sliding a point's foot along the curve is free, so only the part of each
 * distance across the tangent counts: the distance to the tangent line at the
 * foot. This is the tangent distance minimization of Wang, Pottmann and Liu,
 * "Fitting B-spline curves to point clouds by curvature-based squared distance
 * minimization", ACM Transactions on Graphics 25 (2006), which converges
 * quadratically where refitting at fixed parameters converges linearly.
 */
function improve(
  p: AutoMovieVector3Tuple[],
  weights: number[],
  left: AutoMovieVector3Tuple,
  right: AutoMovieVector3Tuple,
  from: IFitState,
): IFitState | null {
  const [start, first, second, end] = from.controls as [
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
    AutoMovieVector3Tuple,
  ];
  let aa: number = 0,
    ab: number = 0,
    bb: number = 0,
    ar: number = 0,
    br: number = 0;
  for (let i: number = 1; i < p.length - 1; i++) {
    const t: number = from.u[i]!,
      s: number = 1 - t;
    const tangent: AutoMovieVector3Tuple | null = unit(
      AutoMovieGeometryBernsteinAlgebra64.value(from.derivative, t),
    );
    // A foot at a cusp has no tangent and constrains the whole distance.
    const across = (v: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      tangent === null
        ? v
        : AutoMovieGeometryCurveMath64.sub(
            v,
            AutoMovieGeometryCurveMath64.scale(tangent, dot(v, tangent)),
          );
    const a: AutoMovieVector3Tuple = across(
      AutoMovieGeometryCurveMath64.scale(left, 3 * t * s * s),
    );
    const b: AutoMovieVector3Tuple = across(
      AutoMovieGeometryCurveMath64.scale(right, 3 * t * t * s),
    );
    const r: AutoMovieVector3Tuple = across(
      AutoMovieGeometryCurveMath64.sub(p[i]!, from.places[i]!),
    );
    const weight: number = weights[i]!;
    aa += weight * dot(a, a);
    ab += weight * dot(a, b);
    bb += weight * dot(b, b);
    ar += weight * dot(a, r);
    br += weight * dot(b, r);
  }
  const determinant: number = aa * bb - ab * ab;
  // Handles that move the curve alike, or whose products overflowed, fail the acceptance.
  const independent: boolean = determinant > 64 * Number.EPSILON * aa * bb;
  if (!independent) return null;
  const da: number = (ar * bb - br * ab) / determinant,
    db: number = (br * aa - ar * ab) / determinant;
  // Handles that reach zero length or beyond would reverse the end tangents.
  const alpha: number = distance(start, first),
    beta: number = distance(end, second);
  for (
    let part: number = 1;
    alpha + part * da !== alpha || beta + part * db !== beta;
    part /= 2
  ) {
    if (alpha + part * da <= 0 || beta + part * db <= 0) continue;
    const controls: AutoMovieBernsteinPolynomial64 = [
      start,
      AutoMovieGeometryCurveMath64.add(
        start,
        AutoMovieGeometryCurveMath64.scale(left, alpha + part * da),
      ),
      AutoMovieGeometryCurveMath64.add(
        end,
        AutoMovieGeometryCurveMath64.scale(right, beta + part * db),
      ),
      end,
    ];
    const derivative: AutoMovieBernsteinPolynomial64 =
      AutoMovieGeometryBernsteinAlgebra64.tangent(controls);
    // The new curve at the old parameters, where the feet start to slide.
    const starts: AutoMovieVector3Tuple[] = locate(controls, from.u);
    const u: number[] | null = feet(p, from.u, derivative, starts);
    if (u === null) continue;
    const places: AutoMovieVector3Tuple[] = locate(controls, u);
    const next: number = cost(p, weights, places);
    if (next < from.cost)
      return {
        u,
        controls,
        derivative,
        places,
        cost: next,
        motion: motion(starts, places, part * Math.max(Math.abs(da), Math.abs(db))),
      };
  }
  return null;
}

/**
 * Move every interior parameter by one Newton step towards the foot of its
 * point.
 *
 * Points may move past the old places of their neighbours, but not past each
 * other. Where the full steps would change the order, each step is kept only as
 * far as it stays between its old neighbours. Null when even that fails.
 *
 * @param d The derivative of the curve.
 * @param places The curve at every parameter of `u`.
 */
function feet(
  p: AutoMovieVector3Tuple[],
  u: readonly number[],
  d: AutoMovieBernsteinPolynomial64,
  places: readonly AutoMovieVector3Tuple[],
): number[] | null {
  const dd: AutoMovieBernsteinPolynomial64 =
    AutoMovieGeometryBernsteinAlgebra64.tangent(d);
  const free: number[] = u.slice(),
    bounded: number[] = u.slice();
  for (let i: number = 1; i < u.length - 1; i++) {
    const q: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.sub(
      places[i]!,
      p[i]!,
    );
    const v: AutoMovieVector3Tuple =
        AutoMovieGeometryBernsteinAlgebra64.value(d, u[i]!),
      a: AutoMovieVector3Tuple = AutoMovieGeometryBernsteinAlgebra64.value(
        dd,
        u[i]!,
      );
    const candidate: number = u[i]! - dot(q, v) / (dot(v, v) + dot(q, a));
    free[i] = candidate;
    if (candidate > u[i - 1]! && candidate < u[i + 1]!) bounded[i] = candidate;
  }
  return increasing(free) ? free : increasing(bounded) ? bounded : null;
}

/**
 * Upper bound of how far any matched curve point moved in one step.
 *
 * The two inner Bernstein weights add up to at most 3/4, which bounds the motion
 * at a fixed parameter. The slide of a foot along the new curve is added.
 *
 * @param starts The new curve at the old parameters.
 * @param places The new curve at the new parameters.
 */
function motion(
  starts: readonly AutoMovieVector3Tuple[],
  places: readonly AutoMovieVector3Tuple[],
  handle: number,
): number {
  let slide: number = 0;
  for (let i: number = 1; i < places.length - 1; i++)
    slide = Math.max(slide, distance(starts[i]!, places[i]!));
  return 0.75 * handle + slide;
}

/** The curve at every parameter. */
function locate(
  controls: AutoMovieBernsteinPolynomial64,
  u: readonly number[],
): AutoMovieVector3Tuple[] {
  return u.map(
    (t: number): AutoMovieVector3Tuple =>
      AutoMovieGeometryBernsteinAlgebra64.value(controls, t),
  );
}

/** Whether every parameter exceeds the one before it. */
function increasing(u: readonly number[]): boolean {
  return u.every((x: number, i: number): boolean => i === 0 || x > u[i - 1]!);
}

/** Weighted sum of squared distances between the points and their feet. */
function cost(
  p: AutoMovieVector3Tuple[],
  weights: number[],
  places: readonly AutoMovieVector3Tuple[],
): number {
  let sum: number = 0;
  for (let i: number = 0; i < p.length; i++) {
    const r: AutoMovieVector3Tuple = AutoMovieGeometryCurveMath64.sub(
      p[i]!,
      places[i]!,
    );
    sum += weights[i]! * dot(r, r);
  }
  return sum;
}

/**
 * Divide the curve at its matched points and bound the elevated polynomial
 * difference of each part from its chord.
 *
 * @param places The curve at every parameter of `u`.
 * @param chords The cubic chord that ends at each point of the whole path.
 * @param first The index of the span's first point in the whole path.
 */
function error(
  p: AutoMovieVector3Tuple[],
  u: readonly number[],
  controls: AutoMovieBernsteinPolynomial64,
  places: readonly AutoMovieVector3Tuple[],
  chords: readonly AutoMovieBernsteinPolynomial64[],
  first: number,
): IFitErrors | null {
  let sample: number = 0,
    bound: number = 0,
    split: number = Math.floor(p.length / 2);
  for (let i: number = 0; i < p.length; i++)
    sample = Math.max(sample, distance(p[i]!, places[i]!));
  for (let i: number = 0; i + 1 < p.length; i++) {
    const chord: AutoMovieBernsteinPolynomial64 = chords[first + i + 1]!;
    // Restrict the original cubic at the retained parameters. Cutting
    // successive remainders accumulates rounding across unrelated chords
    // and can move the largest residual to a different chart boundary knot.
    const part: AutoMovieBernsteinPolynomial64 = p.length === 2
      ? controls
      : AutoMovieGeometryBernsteinSubdivision64.restrict(controls, u[i]!, u[i + 1]!);
    const estimate: number = Math.max(
      distance(part[0]!, chord[0]!),
      distance(part[1]!, chord[1]!),
      distance(part[2]!, chord[2]!),
      distance(part[3]!, chord[3]!),
    );
    if (estimate > bound) {
      bound = estimate;
      split = i + 1;
    }
  }
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (sample + bound === Infinity) return null;
  // Direct endpoint evaluations and restricted controls can round apart.
  return { sample, bound: Math.max(sample, bound), split };
}

/**
 * Dot product for the physical least-squares and Newton equations.
 */
function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/**
 * Euclidean point distance in millimetres.
 */
function distance(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): number {
  return AutoMovieGeometryMath.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Normalize a measurable tangent without inventing a direction at degeneracy.
 */
function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
  const length: number = AutoMovieGeometryMath.norm(a);
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (length <= 0 || length === Infinity) return null;
  return AutoMovieGeometryCurveMath64.scale(a, 1 / length);
}

interface IFitWorkItem {
  first: number;
  last: number;
  left: AutoMovieVector3Tuple;
  right: AutoMovieVector3Tuple;
}

interface IFitErrors {
  sample: number;
  bound: number;
  split: number;
}

interface IFitState {
  u: readonly number[];
  controls: AutoMovieBernsteinPolynomial64;
  derivative: AutoMovieBernsteinPolynomial64;
  /** The curve at every parameter of `u`. */
  places: readonly AutoMovieVector3Tuple[];
  cost: number;
  /** Upper bound in millimetres of the last step's motion, infinite before the first. */
  motion: number;
}

interface ISolveResult {
  controls: AutoMovieBernsteinPolynomial64;
  fallback: boolean;
}
