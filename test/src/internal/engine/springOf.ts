/**
 * The stiffness and the damping with which a mass, or an inertia, swings at a
 * frequency: `m w^2` and `2 z m w`.
 *
 * @param mass Kilograms, or kilogram square metres for a turn.
 * @param behaviour The angular frequency in radians per second, and the damping
 *   as a share of the critical one.
 */
export function springOf(
  mass: number,
  behaviour: { readonly frequency: number; readonly dampingRatio: number },
): { readonly stiffness: number; readonly damping: number } {
  const { frequency, dampingRatio } = behaviour;
  return {
    stiffness: mass * frequency ** 2,
    damping: 2 * dampingRatio * mass * frequency,
  };
}
