/**
 * Find the edges or faces incident to a group of particles, once each in cloth order.
 * The connections stay the same as the cloth moves and the group grows.
 *
 * @param rows Pairs of particles for edges or triples for faces.
 */
export function prepareGarmentRows(
  count: number,
  rows: ArrayLike<number>,
  width: 2 | 3,
): (particles: ReadonlySet<number>) => Uint32Array {
  const incident: number[][] = Array.from({ length: count }, () => []);
  for (let at: number = 0; at < rows.length; at += width)
    for (let k: number = 0; k < width; ++k)
      incident[rows[at + k]!]!.push(at / width);
  return (particles) => {
    const found = new Set<number>();
    for (const particle of particles)
      for (const row of incident[particle]!) found.add(row);
    return Uint32Array.from(found).sort();
  };
}
