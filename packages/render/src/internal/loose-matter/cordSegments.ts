import type { IAutoMovieRigLooseCord } from "@automovie/interface";

/** The pieces of a whole cord, as two point numbers each. */
export function cordSegments(
  { closed }: IAutoMovieRigLooseCord,
  count: number,
): readonly number[] {
  return [
    ...Array.from({ length: count - 1 }, (_, i): readonly number[] => [i, i + 1]).flat(),
    ...(closed ? [count - 1, 0] : []),
  ];
}
