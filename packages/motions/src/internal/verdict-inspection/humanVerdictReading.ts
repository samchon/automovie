/**
 * A reading with its unit, metres in millimetres.
 */
export function humanVerdictReading(value: number, unit: string): string {
  return unit === "m"
    ? `${(value * 1000).toFixed(1)} mm`
    : `${value === Infinity ? "infinite" : value.toFixed(3)} ${unit}`;
}
