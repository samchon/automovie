import type { ILooseCase } from "./ILooseCase";
import { alignTurn } from "./alignTurn";
import { multiplyTurns } from "./multiplyTurns";
import { readWay } from "./readWay";
import { turnAbout } from "./turnAbout";

/**
 * Let the attitudes of pieces of cords follow their directions.
 *
 * Each turns by the least turn that brings it in line, so nothing twists it but what is given.
 *
 * @param bases Rest places of all points.
 * @param attitudes Four numbers for each piece. They are not changed.
 * @param twists Radians by which each piece turns about itself.
 * @param clamps Attitudes that links give to pieces.
 * @reference Bergou, Wardetzky, Robinson, Audoly and Grinspun, Discrete elastic rods, ACM
 *   TOG 27(3), 2008, section 3: the frame that is carried along without a twist.
 */
export function turnPieces(
  { curls, pieces }: Pick<ILooseCase, "curls" | "pieces">,
  bases: Float64Array,
  attitudes: Float64Array,
  places: Float64Array,
  twists: Float64Array,
  clamps: ReadonlyMap<number, readonly number[]>,
): Float64Array {
  if (curls.length === 0) return attitudes;
  const out: Float64Array = attitudes.slice();
  for (const piece of new Set(curls.flatMap(({ pieces: own }) => own))) {
    const [a, b]: [number, number] = [pieces[2 * piece], pieces[2 * piece + 1]];
    const now: readonly number[] = readWay(places, a, b).unit;
    const turn: readonly number[] = alignTurn(
      clamps.get(piece) ?? [...attitudes.subarray(4 * piece, 4 * piece + 4)],
      readWay(bases, a, b).unit,
      now,
    );
    const twist: number = twists[piece];
    out.set(
      twist === 0
        ? turn
        : multiplyTurns(
            turnAbout(twist * now[0], twist * now[1], twist * now[2]),
            turn,
          ),
      4 * piece,
    );
  }
  return out;
}
