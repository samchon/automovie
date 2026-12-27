import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImagePointsNormalization,
} from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Normalize pixel points as Hartley's eight-point algorithm does.
 *
 * A nonempty population is centred, and scaled so its mean Euclidean distance
 * is sqrt(2). The normalization changes the fitting chart, never the source
 * pixels.
 *
 * @param points The matched image points, in pixels.
 * @returns The normalized coordinates and the row-major similarity transform.
 * @see https://users.cecs.anu.edu.au/~hartley/Papers/fundamental/fundamental.pdf
 */
export function normalizeRecoveryImagePoints(
  points: readonly (readonly [number, number])[],
  path: string = "$input.points",
): IAutoMovieResult<IAutoMovieRecoveryImagePointsNormalization.IResult, IAutoMovieRecoveryError.IAdmission, null> {
  function refuse(
    value: unknown,
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IAdmission> {
    return refuseRecoveryAdmission(
      path,
      value,
      "A nonempty pixel population admitting a representable similarity transform.",
      reason,
      "Supply distinct matched pixel centres at a representable scale.",
    );
  }
  if (points.length === 0)
    return refuse(points.length, "camera-design: empty point population");
  let cx: number = 0,
    cy: number = 0;
  for (const point of points) {
    if (
      point[0] > -Infinity &&
      point[0] < Infinity &&
      point[1] > -Infinity &&
      point[1] < Infinity
    ) {
      cx += point[0];
      cy += point[1];
    } else return refuse(point, "camera-design: nonfinite image point");
  }
  cx /= points.length;
  cy /= points.length;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (cx > -Infinity && cx < Infinity && cy > -Infinity && cy < Infinity) {
    // Finite centre.
  } else
    return refuse(
      { centre: [cx, cy] },
      "camera-design: coincident or unrepresentable normalization",
    );
  let distance: number = 0;
  for (const point of points)
    distance += AutoMovieGeometryMath.hypot(point[0] - cx, point[1] - cy);
  distance /= points.length;
  const scale: number = Math.SQRT2 / distance;
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    distance > 0 &&
    distance < Infinity &&
    scale > 0 &&
    scale < Infinity
  ) {
    // Finite positive mean spread and scale.
  } else
    return refuse(
      { meanDistance: distance, scale },
      "camera-design: coincident or unrepresentable normalization",
    );
  const normalized: [number, number][] = points.map(
    (point: readonly [number, number]): [number, number] => [
      (point[0] - cx) * scale,
      (point[1] - cy) * scale,
    ],
  );
  const transform: number[] = [
    scale,
    0,
    -scale * cx,
    0,
    scale,
    -scale * cy,
    0,
    0,
    1,
  ];
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    transform[2]! > -Infinity &&
    transform[2]! < Infinity &&
    transform[5]! > -Infinity &&
    transform[5]! < Infinity
  ) {
    for (const point of normalized) {
      if (
        point[0] > -Infinity &&
        point[0] < Infinity &&
        point[1] > -Infinity &&
        point[1] < Infinity
      ) {
        continue;
      }
      return refuse(
        { centre: [cx, cy], scale },
        "camera-design: coincident or unrepresentable normalization",
      );
    }
    return { success: true, value: { points: normalized, transform } };
  }
  return refuse(
    { centre: [cx, cy], scale },
    "camera-design: coincident or unrepresentable normalization",
  );
}
