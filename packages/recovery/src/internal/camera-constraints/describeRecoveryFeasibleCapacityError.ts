/** Describe the exhausted camera fit capacity. */
export function describeRecoveryFeasibleCapacityError(
  reason: "resident" | "direction-entries" | "direction-work",
): string {
  return `camera-feasible-capacity: ${reason}`;
}
