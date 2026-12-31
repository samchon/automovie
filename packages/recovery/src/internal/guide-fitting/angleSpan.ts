/** Positive counterclockwise arc, with a full turn for coincident endpoints. */
export function angleSpan(from: number, to: number): number {
  return to > from ? to - from : Math.PI * 2 + (to - from);
}
