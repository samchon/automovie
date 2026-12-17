import type { IAutoMovieAffordance } from "@automovie/interface";

/**
 * The leather a tread hangs on: the first slider up the tread's chain of
 * `rides`, past the iron's level hinge and below its swing. Its travel is the
 * tread's drop below the default, in metres (`AutoMovieArchetypeEquine`).
 * Parameter affordances: The mount's contacts.
 * Parameter tread: The tread's contact id.
 * Returns: The leather slider, or undefined for an iron of fixed length.
 */
export function prepareMountHangLeather(
  affordances: readonly IAutoMovieAffordance[],
  tread: string,
): IAutoMovieAffordance | undefined {
  let id: string | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === tread,
  )?.rides;
  while (id !== undefined) {
    const carrier: IAutoMovieAffordance | undefined = affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === id,
    );
    if (carrier?.kind === "slider") return carrier;
    if (carrier?.kind !== "hinge" || carrier.follows === undefined)
      return undefined;
    id = carrier.rides;
  }
  return undefined;
}
