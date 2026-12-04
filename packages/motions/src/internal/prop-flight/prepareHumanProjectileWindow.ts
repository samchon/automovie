import type {
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Prepare a conservative reach test for a drag-free sphere over a whole flight.
 * Like Box2D v3.1.1 `b2SolveContinuous`, use a swept box before measuring a
 * pair. Bound the linear and acceleration terms of the actual ballistic reader
 * separately. The terms and their rounded sum are monotone in their operands,
 * so the box also encloses a coordinate extremum inside the window.
 *
 * @param projectile The launch data the flight reader uses.
 * @param horizon The last flight second, included.
 * @param radius The swept sphere radius, metres.
 * @returns A test of the existing root rejection sphere's clearance, or no
 *   certificate for an unbounded, numerically extreme, or drag-driven flight.
 * @see {@link https://github.com/erincatto/box2d/blob/v3.1.1/src/solver.c#L389-L450}
 */
export function prepareHumanProjectileWindow(
  projectile: IAutoMovieProjectile,
  horizon: number,
  radius: number,
): ((root: IAutoMovieVector3, reach: number) => boolean) | undefined {
  if (
    projectile.drag !== undefined ||
    !Number.isFinite(horizon) ||
    horizon <= 0 ||
    !Number.isFinite(radius) ||
    radius < 0
  )
    return undefined;
  const squaredHalf: number = 0.5 * horizon * horizon;
  const { origin, velocity, gravity } = projectile;
  const x: IAxis = bounds(
    origin.x,
    velocity.x * horizon,
    gravity.x * squaredHalf,
  );
  const y: IAxis = bounds(
    origin.y,
    velocity.y * horizon,
    gravity.y * squaredHalf,
  );
  const z: IAxis = bounds(
    origin.z,
    velocity.z * horizon,
    gravity.z * squaredHalf,
  );
  if (!admitted(x) || !admitted(y) || !admitted(z)) return undefined;
  return (root: IAutoMovieVector3, reach: number): boolean => {
    if (!finite(root.x) || !finite(root.y) || !finite(root.z) || !(reach > 0))
      return false;
    const separation: number = Math.max(
      x.low - root.x,
      root.x - x.high,
      y.low - root.y,
      root.y - y.high,
      z.low - root.z,
      root.z - z.high,
    );
    // The scalar scan subtracts the reach and the weapon radius from a
    // rounded Euclidean norm. Leave room for the rounded subtraction,
    // normalization and rescaling of the norm, and both radius operations.
    return separation > (reach + radius) * (1 + 8 * Number.EPSILON);
  };
}

interface IAxis {
  low: number;
  high: number;
}

function bounds(origin: number, linear: number, acceleration: number): IAxis {
  const end: number = origin + linear;
  return {
    low: Math.min(origin, end) + Math.min(0, acceleration),
    high: Math.max(origin, end) + Math.max(0, acceleration),
  };
}

function admitted({ low, high }: IAxis): boolean {
  return finite(low) && finite(high);
}

/* Keep every difference and its 3D norm representable in the scalar scan. */
function finite(value: number): boolean {
  return Math.abs(value) <= Number.MAX_VALUE / 4;
}
