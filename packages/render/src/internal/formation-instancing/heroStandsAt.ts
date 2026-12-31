import type { IAutoMovieCompiledFormationHero } from "@automovie/interface";

/** Whether the node of a hero replaces its slot at a second of the shot. */
export function heroStandsAt(
  { from, to }: Pick<IAutoMovieCompiledFormationHero, "from" | "to">,
  t: number,
): boolean {
  return (from === undefined || t >= from) && (to === undefined || t < to);
}
