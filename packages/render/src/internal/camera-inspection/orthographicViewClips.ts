/**
 * The clip depths of a parallel view that states none, from the eye's distance
 * to its target.
 *
 * Parallel depth is even, so 64 distances still leave a 24-bit buffer steps of
 * four millionths of the distance. The rule needs only the eye and the target,
 * so a recorded view repeats with the same clips.
 */
export function orthographicViewClips(distance: number): {
  near: number;
  far: number;
} {
  return { near: distance / 1024, far: distance * 64 };
}
