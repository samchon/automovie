import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { measurePieces } from "./measurePieces";
import { readBase } from "./readBase";

/**
 * Tell once of each cord when it parts, which is not computed here.
 *
 * @param second Second of the state.
 */
export function checkCords(
  given: ILooseCase,
  { places, bases }: Pick<ILooseState, "places" | "bases">,
  second: number,
): void {
  const { cords, pieces, report } = given;
  // A strain that stayed counts too, so a cord that yields is not drawn out without an end.
  if (cords.some(({ cord }) => cord.breaks !== undefined)) {
    const [long, short]: readonly Float64Array[] = [places, readBase(given, bases, second)].map((all) => measurePieces(pieces, all));
    for (const { cord, start, pieces: own } of cords)
      for (let piece: number = start; piece < start + own; ++piece) {
        const strain: number = long[piece] / short[piece] - 1;
        // @todo Part the cord here and go on with one point more.
        if (cord.breaks !== undefined && strain > cord.breaks && report.once(`parts/${start}`))
          report.tell("uncalculated", [second, strain], `a strain of at most ${cord.breaks}`, `Cord "${cord.id}" parts at second ${second} at piece ${piece - start}, and a cord is not parted here yet. It goes on whole.`, "Pull it less, or declare no bound.");
      }
  }
}
