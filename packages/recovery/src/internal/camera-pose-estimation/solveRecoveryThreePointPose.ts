import {
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryMapPose } from "../contracts";

/**
 * Find every camera pose that sees three world points along three unit rays.
 *
 * The cosine rule relates the distances `d_i` along the rays to the sides of the
 * world triangle. Dividing by `d_1` leaves two conics in `x = d_2 / d_1` and
 * `y = d_3 / d_1`. Their difference is linear in `x`, and putting it back gives
 * one quartic in `y`, so at most four poses exist. Newton steps on the three
 * distance equations then remove the rounding of the elimination.
 *
 * @param rays Unit directions in the camera frame.
 * @param points World points paired with the rays.
 * @returns World-to-camera poses with the points in front of the camera along
 *   their rays; empty for points on one line or rays that no pose explains.
 * @see https://doi.org/10.1007/BF02028352
 */
export function solveRecoveryThreePointPose(
  rays: readonly Readonly<AutoMovieVector3Tuple>[],
  points: readonly Readonly<AutoMovieVector3Tuple>[],
): IAutoMovieRecoveryMapPose[] {
  const { cross, dot, sub } = AutoMovieGeometrySolidVector;
  // The longest side comes last, because it divides the first distance.
  const [first, second, third]: number[] = [0, 1, 2]
    .map((lone: number): { lone: number; side: number } => {
      const side: AutoMovieVector3Tuple = sub(points[(lone + 1) % 3]!, points[(lone + 2) % 3]!);
      return { lone, side: dot(side, side) };
    })
    .sort((a: { side: number }, b: { side: number }): number => a.side - b.side)
    .map(({ lone }: { lone: number }): number => lone);
  // The side opposite the last point in order joins the two others.
  const order: number[] = [first!, third!, second!];
  const f: Readonly<AutoMovieVector3Tuple>[] = order.map(
    (at: number): Readonly<AutoMovieVector3Tuple> => rays[at]!,
  );
  const p: Readonly<AutoMovieVector3Tuple>[] = order.map(
    (at: number): Readonly<AutoMovieVector3Tuple> => points[at]!,
  );
  const square = (i: number, j: number): number => {
    const side: AutoMovieVector3Tuple = sub(p[i]!, p[j]!);
    return dot(side, side);
  };
  const a: number = square(1, 2),
    b: number = square(0, 2),
    c: number = square(0, 1);
  const world: AutoMovieVector3Tuple[] | null = frameRecoveryTriangle(p);
  if (world === null) return [];
  const alpha: number = dot(f[1]!, f[2]!),
    beta: number = dot(f[0]!, f[2]!),
    gamma: number = dot(f[0]!, f[1]!);
  // x = N(y) / D(y), from the difference of both conics.
  const top: number[] = [a - c + b, -2 * beta * (a - c), a - c - b],
    bottom: number[] = [2 * b * gamma, -2 * b * alpha];
  const squared: number[] = multiplyPowers(bottom, bottom);
  const quartic: number[] = [0, 0, 0, 0, 0];
  for (const [part, factor] of [
    [squared, b],
    [multiplyPowers(top, top), b],
    [multiplyPowers(top, bottom), -2 * b * gamma],
    [multiplyPowers([1, -2 * beta, 1], squared), -c],
  ] as const)
    part.forEach((value: number, i: number): void => {
      quartic[i] = quartic[i]! + factor * value;
    });
  // Ratios above one are read as reciprocals, so open (0, 1) misses the y = 1 seam.
  const { rootsViewPolynomial } = AutoMovieGeometryExactPolynomialsOperations;
  const ratios: number[] = [
    ...rootsViewPolynomial(quartic),
    1,
    ...rootsViewPolynomial(quartic.slice().reverse())
      .filter((root: number): boolean => root > 0)
      .map((root: number): number => 1 / root),
  ];
  const found: AutoMovieVector3Tuple[] = [];
  for (const y of ratios) {
    const denominator: number = 1 + y * y - 2 * beta * y;
    if (denominator <= 0) continue;
    const near: number = b / denominator;
    const height: number = Math.sqrt(Math.max(0, gamma * gamma - 1 + c / near));
    for (const x of [gamma + height, gamma - height]) {
      const d: AutoMovieVector3Tuple | null = polish([
        Math.sqrt(near),
        x * Math.sqrt(near),
        y * Math.sqrt(near),
      ]);
      if (d === null) continue;
      const known: boolean = found.some(
        (other: AutoMovieVector3Tuple): boolean =>
          other.every(
            (value: number, i: number): boolean => Math.abs(value - d[i]!) <= Math.sqrt(Number.EPSILON) * value,
          ),
      );
      if (!known) found.push(d);
    }
  }

  /** What the cosine rule leaves over at three distances. */
  function measure(d: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple {
    return [
      d[0] * d[0] + d[1] * d[1] - 2 * d[0] * d[1] * gamma - c,
      d[0] * d[0] + d[2] * d[2] - 2 * d[0] * d[2] * beta - b,
      d[1] * d[1] + d[2] * d[2] - 2 * d[1] * d[2] * alpha - a,
    ];
  }

  /** Newton steps while they lower the residual; null when it does not vanish. */
  function polish(start: AutoMovieVector3Tuple): AutoMovieVector3Tuple | null {
    let d: AutoMovieVector3Tuple = start,
      left: AutoMovieVector3Tuple = measure(d),
      size: number = AutoMovieGeometryMath.norm(left);
    for (;;) {
      const rows: AutoMovieVector3Tuple[] = [
        [2 * (d[0] - d[1] * gamma), 2 * (d[1] - d[0] * gamma), 0],
        [2 * (d[0] - d[2] * beta), 0, 2 * (d[2] - d[0] * beta)],
        [0, 2 * (d[1] - d[2] * alpha), 2 * (d[2] - d[1] * alpha)],
      ];
      const columns: AutoMovieVector3Tuple[] = [
        cross(rows[1]!, rows[2]!),
        cross(rows[2]!, rows[0]!),
        cross(rows[0]!, rows[1]!),
      ];
      const determinant: number = dot(rows[0]!, columns[0]!);
      if (determinant === 0) break;
      const next: AutoMovieVector3Tuple = [0, 1, 2].map(
        (k: number): number =>
          d[k]! - (columns[0]![k]! * left[0] + columns[1]![k]! * left[1] + columns[2]![k]! * left[2]) / determinant,
      ) as AutoMovieVector3Tuple;
      const after: AutoMovieVector3Tuple = measure(next);
      const length: number = AutoMovieGeometryMath.norm(after);
      if (length < size) {
        d = next;
        left = after;
        size = length;
      } else break;
    }
    // Each residual sums four terms of the size of the squared distances.
    const rounding: number = 4 *
      Number.EPSILON *
      (d[0] * d[0] +
      d[1] * d[1] +
      d[2] * d[2]);
    return d.every((value: number): boolean => value > 0) && size <= rounding
      ? d
      : null;
  }

  const poses: IAutoMovieRecoveryMapPose[] = [];
  for (const d of found) {
    const seen: AutoMovieVector3Tuple[] = d.map(
      (length: number, i: number): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.scale(f[i]!, length),
    );
    const camera: AutoMovieVector3Tuple[] | null = frameRecoveryTriangle(seen);
    if (camera === null) continue;
    const rotation: number[] = [];
    for (let row: number = 0; row < 3; row++)
      for (let column: number = 0; column < 3; column++)
        rotation.push(
          camera[0]![row]! * world[0]![column]! +
            camera[1]![row]! * world[1]![column]! +
            camera[2]![row]! * world[2]![column]!,
        );
    // The middles of both triangles share the rounding among the points.
    poses.push({
      rotation,
      translation: [0, 1, 2].map(
        (row: number): number =>
          (seen[0]![row]! + seen[1]![row]! + seen[2]![row]!) / 3 -
          [0, 1, 2].reduce(
            (sum: number, column: number): number =>
              sum + (rotation[3 * row + column]! * (p[0]![column]! + p[1]![column]! + p[2]![column]!)) / 3,
            0,
          ),
      ) as AutoMovieVector3Tuple,
    });
  }
  return poses;
}

/** Right-handed axes along the first side and across the plane of a triangle. */
function frameRecoveryTriangle(
  points: readonly Readonly<AutoMovieVector3Tuple>[],
): AutoMovieVector3Tuple[] | null {
  const { cross, dot, scale, sub } = AutoMovieGeometrySolidVector;
  const side: AutoMovieVector3Tuple = sub(points[1]!, points[0]!),
    other: AutoMovieVector3Tuple = sub(points[2]!, points[0]!);
  const normal: AutoMovieVector3Tuple = cross(side, other);
  const length: number = Math.sqrt(dot(side, side)),
    area: number = Math.sqrt(dot(normal, normal));
  // An area below the rounding of its products has no direction.
  if (area <= 4 * Number.EPSILON * length * Math.sqrt(dot(other, other)))
    return null;
  const x: AutoMovieVector3Tuple = scale(side, 1 / length),
    z: AutoMovieVector3Tuple = scale(normal, 1 / area);
  return [x, cross(z, x), z];
}

/** The product of two polynomials with coefficients in increasing power. */
function multiplyPowers(a: readonly number[], b: readonly number[]): number[] {
  const product: number[] = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x: number, i: number): void =>
    b.forEach((y: number, j: number): void => {
      product[i + j] = product[i + j]! + x * y;
    }),
  );
  return product;
}
