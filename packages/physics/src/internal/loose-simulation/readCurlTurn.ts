import type { ILooseCurl } from "./ILooseCurl";
import { multiplyTurns } from "./multiplyTurns";
import { readTurn } from "./readTurn";

/** Read the turn from the first piece of a curl to the second beyond the rest shape, radians in world axes. */
export function readCurlTurn(
  { pieces: [p, q] }: Pick<ILooseCurl, "pieces">,
  attitudes: Float64Array,
): [number, number, number] {
  return readTurn(
    multiplyTurns(attitudes.subarray(4 * q, 4 * q + 4), [
      -attitudes[4 * p],
      -attitudes[4 * p + 1],
      -attitudes[4 * p + 2],
      attitudes[4 * p + 3],
    ]),
  );
}
