import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/** A bend needs two segments. A ring needs at least three distinct points. */
export function divideCord({
  lengths,
  bending,
  limit,
  type,
}: AutoMoviePhysicsCordMechanics.IDivideProps): AutoMoviePhysicsCordMechanics.IDivision {
  const piece: number = Math.min(bending, limit);
  if (lengths.length === 0 || !(piece > 0))
    throw new RangeError("A cord needs a span and a positive segment length.");
  const least: number = Math.ceil((type === "closed" ? 3 : 2) / lengths.length);
  const counts: number[] = new Array(lengths.length);
  let points: number = type === "closed" ? 0 : 1;
  for (let index = 0; index < lengths.length; ++index) {
    const span: number = lengths[index]!;
    if (!(span >= 0) || span === Infinity)
      throw new RangeError("Cord span lengths must be finite and nonnegative.");
    const minimum: number = type === "line" ? (index === 1 ? 2 : 0) : least;
    const count = Math.max(minimum, Math.ceil(span / piece));
    counts[index] = count;
    points += count;
  }
  return { counts, points };
}
