import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

const { binary64SumProductsSign } = AutoMovieGeometryBinary64Operations;

/** Whether all three two-coordinate determinants vanish exactly. */
export function exactCollinear(
  vx: number,
  vy: number,
  vz: number,
  ax: number,
  ay: number,
  az: number,
): boolean {
  return (
    detZero(vy, az, vz, ay) &&
    detZero(vz, ax, vx, az) &&
    detZero(vx, ay, vy, ax)
  );
}

function detZero(a: number, b: number, c: number, d: number): boolean {
  if ((a === 0 || b === 0) && (c === 0 || d === 0)) return true;
  return binary64SumProductsSign([[a, b], [-c, d]]) === 0;
}
