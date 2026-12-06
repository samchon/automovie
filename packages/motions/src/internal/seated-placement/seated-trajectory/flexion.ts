/**
 * The peak trunk flexion a sit or a rise reaches, degrees: `35 + 50 (1 - r)`.
 * A lower seat needs more trunk flexion (Janssen, Bussmann and Stam 2002).
 * Parameter ratio: The seat's height over the popliteal height.
 * Returns: Degrees of forward trunk flexion.
 */
export function flexion(ratio: number): number {
  return 35 + 50 * (1 - ratio);
}
