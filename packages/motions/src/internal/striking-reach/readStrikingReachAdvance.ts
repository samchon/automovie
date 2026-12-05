/** Read the distance the staged reach leaves unserved. */
export function readStrikingReachAdvance(
  distance: number,
  comfortable: number,
  limit: number,
): number {
  return Math.min(limit, Math.max(-limit, distance - comfortable));
}
