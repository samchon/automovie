import type { ILooseClamp } from "./ILooseClamp";
import type { ILooseCurl } from "./ILooseCurl";

/** List the pieces with an attitude whose both points the same link carries. */
export function listClamps(
  curls: readonly ILooseCurl[],
  pieces: readonly number[],
  carriers: ReadonlyMap<number, Omit<ILooseClamp, "piece">>,
): readonly ILooseClamp[] {
  return [...new Set(curls.flatMap(({ pieces: own }) => own))].flatMap(
    (piece): readonly ILooseClamp[] => {
      const carrier: Omit<ILooseClamp, "piece"> | undefined = carriers.get(
        pieces[2 * piece],
      );
      return carrier && carrier === carriers.get(pieces[2 * piece + 1])
        ? [{ ...carrier, piece }]
        : [];
    },
  );
}
