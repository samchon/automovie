/**
 * Find which points are one because pairs of them are, directly or through others.
 *
 * @param count How many points there are.
 * @param pairs Two points that are one.
 * @returns The least point of those that are one with each point, or `null` without a pair.
 */
export function joinPoints(
  count: number,
  pairs: readonly (readonly [number, number])[],
): Uint32Array | null {
  if (pairs.length === 0) return null;
  const least: Uint32Array = Uint32Array.from(
    { length: count },
    (_, point) => point,
  );
  function find(point: number): number {
    let at: number = point;
    while (least[at] !== at) at = least[at]!;
    return at;
  }
  for (const [a, b] of pairs) {
    const [one, other]: readonly [number, number] = [find(a), find(b)];
    least[Math.max(one, other)] = Math.min(one, other);
  }
  // No point names a later one, so what it names is final already.
  for (let point: number = 0; point < count; ++point)
    least[point] = least[least[point]!]!;
  return least;
}
