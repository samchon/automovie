/**
 * A ratio to four significant digits for a message.
 */
export function formatInspectionFour(value: number): string {
  return String(Number(value.toPrecision(4)));
}
