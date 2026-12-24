import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";

/**
 * Tell which solids of a link a field or a fluid reaches.
 *
 * @returns Their numbers, `null` for the whole link, and an empty list when it does not reach it.
 */
export function reachLink(
  { on, only }: AutoMoviePhysicsInfluencePreparing.ILaw.IOn,
  body: number,
  link: number,
): readonly number[] | null {
  if (!on.includes(body)) return [];
  if (!only) return null;
  const own: readonly AutoMoviePhysicsInfluencePreparing.ILaw.IReached[] = only.filter(
    (one) => one.body === body && (one.link === null || one.link === link),
  );
  return own.some(
    ({ link: whole, solids }) => whole === null || solids === null,
  )
    ? null
    : [...new Set(own.flatMap(({ solids }) => solids ?? []))];
}
