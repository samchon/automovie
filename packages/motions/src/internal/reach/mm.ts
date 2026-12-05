/**
 * Millimetres to the unit, for a refusal's reason.
 */
export function mm(metres: number): string {
  return (1000 * metres).toFixed(0);
}
