import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The swing a tread hangs from: the topmost independent hinge up the tread's
 * chain of `rides`. The walk passes the iron's level, a hinge that follows the
 * swing, and the stirrup leather, a slider, and stops at any other kind.
 * Parameter affordances: The mount's contacts.
 * Parameter tread: The tread's contact id.
 * Returns: The swing hinge, or undefined for a tread that does not hang.
 */
export function prepareMountHangSwing(
  affordances: readonly IAutoMovieAffordance[],
  tread: string,
): IAutoMovieAffordance | undefined {
  let found: IAutoMovieAffordance | undefined;
  let id: string | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === tread,
  )?.rides;
  while (id !== undefined) {
    const carrier: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (carrier?.kind === "hinge") {
      if (carrier.follows === undefined) found = carrier;
    } else if (carrier?.kind !== "slider") break;
    id = carrier.rides;
  }
  return found;
}
