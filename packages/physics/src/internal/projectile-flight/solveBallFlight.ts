import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import type { IAutoMovieBallisticSolution, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Earliest drag-free flight between distinct world marks, with +Y up.
 * Speed in m/s constrains either the whole launch or its XZ projection.
 * Return null for an unreachable mark or an unrepresentable solution.
 *
 * Invert Drake a09e1934, multibody/benchmarks/free_body/free_body.cc:115-128
 * and test/multibody_plant_free_body_test.cc:92-117. With displacement d
 * and flight time t, v = d/t + (0,g*t/2,0). For a fixed speed the quadratic
 * in t² has a short root best evaluated by rationalizing the difference.
 */
export function solveBallFlight(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  speed: number,
  constraint: "total" | "horizontal",
): IAutoMovieBallisticSolution | null {
  if (speed <= 0) return null;
  const x: number = to.x - from.x;
  const y: number = to.y - from.y;
  const z: number = to.z - from.z;
  const g: number = AutoMovieGeometryGravity.STANDARD;
  let time: number;
  if (constraint === "horizontal") time = Math.hypot(x, z) / speed;
  else {
    const distance: number = Math.hypot(x, y, z);
    const b: number = speed * speed - g * y;
    const reach: number = g * distance;
    if (b < reach) return null;
    const discriminant: number = (b - reach) * (b + reach);
    time = distance / Math.sqrt((b + Math.sqrt(discriminant)) / 2);
  }
  if (time <= 0 || Math3.overflowsBinary64(time)) return null;
  const velocity: IAutoMovieVector3 = { x: x / time, y: y / time + g * time / 2, z: z / time };
  return !Math3.overflowsBinary64(Math.hypot(velocity.x, velocity.y, velocity.z)) ? { time, velocity } : null;
}
