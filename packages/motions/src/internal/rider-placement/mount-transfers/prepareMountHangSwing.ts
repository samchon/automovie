import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The swing a tread hangs from: the first independent hinge up the tread's
 * chain of `rides`, past the iron's level, which follows the swing.
 * Parameter affordances: The mount's contacts.
 * Parameter tread: The tread's contact id.
 * Returns: The swing hinge, or undefined for a tread that does not hang.
 */
export function prepareMountHangSwing(
  affordances: readonly IAutoMovieAffordance[],
  tread: string,
): IAutoMovieAffordance | undefined {
  let found: IAutoMovieAffordance | undefined = articulation(
    affordances,
    declared(affordances, tread)?.rides,
  );
  while (
    found !== undefined &&
    (found.follows !== undefined || articulation(affordances, found.rides))
  )
    found = articulation(affordances, found.rides);
  return found;
}

/**
 * A named hinge, or undefined for any other or missing affordance.
 */
function articulation(
  affordances: readonly IAutoMovieAffordance[],
  id: string | undefined,
): IAutoMovieAffordance | undefined {
  const found: IAutoMovieAffordance | undefined =
    id === undefined ? undefined : declared(affordances, id);
  return found?.kind === "hinge" ? found : undefined;
}

/**
 * The affordance first declared under an id.
 */
function declared(
  affordances: readonly IAutoMovieAffordance[],
  id: string,
): IAutoMovieAffordance | undefined {
  return affordances.find((a: IAutoMovieAffordance): boolean => a.id === id);
}
