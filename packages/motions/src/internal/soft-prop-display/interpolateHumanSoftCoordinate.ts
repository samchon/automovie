/** Read the exact coordinate at a knot or interpolate it within the current step. */
export function interpolateHumanSoftCoordinate(
  first: number,
  next: number,
  share: number,
): number {
  return share === 0 ? first : first + (next - first) * share;
}
