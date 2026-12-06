/** Read the middle of one interval in action seconds. */
export function midpoint(start: number, end: number): number {
  return start + (end - start) / 2;
}
