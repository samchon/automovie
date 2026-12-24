import type {
  IAutoMovieResolvedRig,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/**
 * Prepare the number of the link that carries each bone of a skeleton: its own, or
 * the nearest one above it. A bone without any rides the root.
 */
export function prepareStagedCarrier(
  { links }: Pick<IAutoMovieResolvedRig, "links">,
  { bones }: Pick<IAutoMovieSkeleton, "bones">,
): (bone: string) => number {
  const numbers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, i): [string, number] => [id, i]),
  );
  const parents: ReadonlyMap<string, string | null> = new Map(
    bones.map(({ bone, parent }): [string, string | null] => [bone, parent]),
  );
  return (bone): number => {
    for (let at: string | null | undefined = bone; at; at = parents.get(at)) {
      const number: number | undefined = numbers.get(at);
      if (number !== undefined) return number;
    }
    return 0;
  };
}
