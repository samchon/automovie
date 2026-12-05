import { AutoMovieEngineGravity } from "@automovie/engine";

/**
 * The lean that balances a horizontal push's reaction, degrees forward, or
 * null when the body's weight cannot balance it.
 * Parameter mass: The body's mass, kilograms.
 * Parameter height: Its centre-of-mass height, metres.
 * Parameter force: The push, newtons, positive forward.
 * Parameter hands: The hands' height, metres.
 * Returns: Degrees, or null.
 */
export function lean(
  mass: number,
  height: number,
  force: number,
  hands: number,
): number | null {
  const ratio: number =
    (force * hands) / (mass * AutoMovieEngineGravity.STANDARD * height);
  if (Math.abs(ratio) > 1) return null;
  return (Math.asin(ratio) * 180) / Math.PI;
}
