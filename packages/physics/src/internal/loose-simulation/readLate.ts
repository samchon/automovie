import type { ILooseCase } from "./ILooseCase";
import type { ILooseLate } from "./ILooseLate";
import type { ILooseState } from "./ILooseState";
import { measurePieces } from "./measurePieces";
import { readCurlTurn } from "./readCurlTurn";
import { turnVectorBy } from "./turnVectorBy";

/**
 * Read the strains from which the rate of the present ones counts, as a formula that looks back
 * over two states does.
 *
 * A bend is kept in the axes of the matter. So a cord that turns as a whole has no rate.
 *
 * @param near Share of the state at the begin of the step.
 * @param far Share of the one before it.
 * @param reach Seconds that turn what is left into a rate.
 */
export function readLate(
  { matters, curls, pieces }: ILooseCase,
  { places, before, lengths, attitudes, attitudesBefore }: ILooseState,
  near: number,
  far: number,
  reach: number,
): ILooseLate {
  const shares: readonly number[] = matters.map(
    ({ declared: { retardation } }) => (retardation ?? 0) / reach,
  );
  const out: ILooseLate = {
    shares,
    pieces: new Float64Array(lengths.length),
    curls: new Float64Array(3 * curls.length),
  };
  if (shares.every((share) => share === 0)) return out;
  for (
    const [all, turned, share] of
    [
      [places, attitudes, near],
      [before, attitudesBefore, far],
    ] as const
  ) {
    if (share === 0) continue;
    for (const [piece, length] of measurePieces(pieces, all).entries())
      out.pieces[piece] +=
      share * (length -
      lengths[piece]);
    for (const [number, curl] of curls.entries()) {
      const at: number = 4 * curl.pieces[0];
      const own: readonly number[] = turnVectorBy(
        [-turned[at], -turned[at + 1], -turned[at + 2], turned[at + 3]],
        readCurlTurn(curl, turned),
      );
      for (let axis: number = 0; axis < 3; ++axis)
        out.curls[3 * number +
        axis] += share * own[axis];
    }
  }
  return out;
}
