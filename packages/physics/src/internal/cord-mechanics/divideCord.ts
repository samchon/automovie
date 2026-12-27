import type { AutoMoviePhysicsCordMechanics } from "../../services/AutoMoviePhysicsCordMechanics";

/** A bend needs two segments. A ring needs at least three distinct points. */
export function divideCord({
  lengths,
  bending,
  limit,
  type,
}: AutoMoviePhysicsCordMechanics.IDivideProps): AutoMoviePhysicsCordMechanics.IDivision {
  const piece: number = Math.min(bending, limit);
  const least: number = Math.ceil((type === "closed" ? 3 : 2) / lengths.length);
  const counts: readonly number[] = lengths.map((length, index) => {
    const minimum: number = type === "line" ? (index === 1 ? 2 : 0) : least;
    return Math.max(minimum, Math.ceil(length / piece));
  });
  return {
    counts,
    points: counts.reduce(
      (sum, count) => sum + count,
      type === "closed" ? 0 : 1,
    ),
  };
}
