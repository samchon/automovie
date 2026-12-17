/** Measure the projected reach for the given link lengths and articulation. */
export function measureStrikingReach(
  upper: number,
  along: number,
  flexion: number,
): number {
  const c: number = Math.cos((flexion * Math.PI) / 180);
  return Math.sqrt(upper * upper + along * along + 2 * upper * along * c);
}
