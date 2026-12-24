import type { ILoosePressed } from "./ILoosePressed";
import type { ILooseSunken } from "./ILooseSunken";
import { blendSunken } from "./blendSunken";

/**
 * List the places at which the pressure over a flat face adds up to its force and its moment.
 *
 * The depth changes evenly over the face, and the pressure evenly with the depth between two
 * levels. So the face is cut where the depth is 0 and at each level, and what is left into
 * triangles. In one of them the pressure times a lever is a polynomial of second degree, which
 * the middles of the three sides add up exactly. What left the layer bears nothing and takes no
 * area along.
 *
 * @param corners The outline in order, convex.
 * @param levels Depths, rising, at which the pressure stops growing as it did.
 * @reference Drake a09e1934c7ef (BSD-3-Clause), multibody/plant/hydroelastic_traction_calculator.cc:
 *   the moment of a pressure field by a quadrature of second order over triangles;
 *   https://github.com/RobotLocomotion/drake
 * @reference Elandt, Drumwright,
 *   Sherman and Ruina, A pressure field model for fast, robust approximation of net contact
 *   force and moment between nominally rigid objects, 2019: the surface ends where the pressure
 *   is 0.
 */
export function pressFace(
  corners: readonly ILooseSunken[],
  levels: readonly number[],
): readonly ILoosePressed[] {
  const bounds: readonly number[] = [0, ...levels];
  return bounds.flatMap((low, k) => {
    const deep: readonly ILooseSunken[] = cutDepth(corners, low, 1);
    const band: readonly ILooseSunken[] = k + 1 < bounds.length
      ? cutDepth(deep, bounds[k + 1], -1)
      : deep;
    return band.slice(2).flatMap((last, at): ILoosePressed[] => {
      const triangle: readonly ILooseSunken[] = [band[0], band[at + 1], last];
      const area: number = measureAcross(triangle);
      if (!(area > 0)) return [];
      return triangle.map((one, side) => ({
        ...blendSunken(one, triangle[(side + 1) % 3], 1 / 2),
        area: area / 3,
        growth: 0,
        round: 0,
      }));
    });
  });
}

/** Keep of an outline what lies deeper than a level, or less deep. */
function cutDepth(
  corners: readonly ILooseSunken[],
  level: number,
  sign: 1 | -1,
): readonly ILooseSunken[] {
  return corners.flatMap((one, k) => {
    const next: ILooseSunken = corners[(k + 1) % corners.length];
    const [near, far]: [number, number] = [
      sign * (one.depth - level),
      sign * (next.depth - level),
    ];
    const kept: ILooseSunken[] = near >= 0 ? [one] : [];
    if (near * far < 0) kept.push(blendSunken(one, next, near / (near - far)));
    return kept;
  });
}

/** Area of a triangle as it is seen along its normals, square metres. */
function measureAcross([a, b, c]: readonly ILooseSunken[]): number {
  const [[x, y, z], [u, v, w]]: readonly (readonly number[])[] = [b, c].map(
    ({ place }) => place.map((value, axis) => value - a.place[axis]),
  );
  const [i, j, k]: readonly number[] = [0, 1, 2].map(
    (axis) => a.normal[axis] + b.normal[axis] + c.normal[axis],
  );
  const size: number = Math.sqrt(i * i + j * j + k * k);
  return size > 0
    ? Math.abs(i * (y * w - z * v) + j * (z * u - x * w) + k * (x * v - y * u)) / 2 / size
    : 0;
}
