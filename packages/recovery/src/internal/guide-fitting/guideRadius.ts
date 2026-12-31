/** Linear interpolation inside a validated guide interval. */
export function guideRadius(profile: readonly (readonly [number, number])[], h: number): number {
  let a: number = 0;
  let b: number = profile.length - 1;
  while (a + 1 < b) {
    const mid: number = Math.floor((a + b) / 2);
    if (profile[mid]![0] <= h) a = mid;
    else b = mid;
  }
  const [start, left] = profile[a]!;
  const [end, right] = profile[b]!;
  const t: number = (h - start) / (end - start);
  return (1 - t) * left + t * right;
}
