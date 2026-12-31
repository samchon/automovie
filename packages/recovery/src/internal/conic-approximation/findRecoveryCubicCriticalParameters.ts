import { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieCubicCriticalParameters,
} from "@automovie/interface";

/**
 * Finds critical parameters of four planar Bernstein controls on normalized
 * [0, 1].
 *
 * @reference [Shene, Derivatives of a Bézier Curve](https://pages.mtu.edu/~shene/COURSES/cs3621/NOTES/spline/Bezier/bezier-der.html) expresses the quadratic velocity through the three forward differences.
 */
export function findRecoveryCubicCriticalParameters(
  controls: IAutoMovieCubicCriticalParameters.IControls,
): IAutoMovieCubicCriticalParameters {
  function differences(factor: number): Readonly<AutoMovieVector2Tuple>[] {
    return [
      difference(controls.firstControl, controls.start, factor),
      difference(controls.secondControl, controls.firstControl, factor),
      difference(controls.end, controls.secondControl, factor),
    ];
  }
  let raw: Readonly<AutoMovieVector2Tuple>[] = differences(1);
  // Subtracting opposite coordinates may overflow. Halving every coordinate
  // first bounds each edge by MAX_VALUE and cancels in the normalization.
  if (raw.some(([x, y]): boolean => Math.abs(x) === Infinity || Math.abs(y) === Infinity))
    raw = differences(0.5);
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
  // For P = at³ + bt² + ct + d, det(P', P'') = d0 + e0 t + f t²/2.
  // Differentiating the power basis gives the factors 2, 6 and 12.
  const d0: number = 2 * determinant(c, b);
  const e0: number = 6 * determinant(c, a);
  const f: number = 12 * determinant(b, a);
  const collinear: boolean = d0 === 0 && e0 === 0 && f === 0;
  const zeroCurvature: number[] = collinear
    ? []
    : AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial([
        d0,
        e0,
        f / 2,
      ]);
  // With D = det(P', P''), the isolated affine candidates solve D' = 0
  // or 4(D')² - 9D''D = 0. Expand the latter in ascending powers of t.
  const affineCritical: number[] = collinear
    ? []
    : [
        ...new Set([
          ...AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial([e0, f]),
          ...AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial([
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
  const primary: number[] = vx.some((v: number): boolean => v !== 0) ? vx : vy;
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
  const stationary: number[] = AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial(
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

/** Subtract neighboring controls in the source frame. */
function difference(
  end: Readonly<AutoMovieVector2Tuple>,
  start: Readonly<AutoMovieVector2Tuple>,
  factor: number,
): Readonly<AutoMovieVector2Tuple> {
  return [factor * end[0] - factor * start[0], factor * end[1] - factor * start[1]];
}
