import type { ILooseCase } from "./ILooseCase";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read the attitudes that links give to the pieces that they carry, by piece.
 *
 * @param states Thirteen numbers for each rigid body.
 * @param known What was read of the same second and side before. What leads stays as it is there.
 */
export function readClamps(
  one: ILooseCase,
  states: Float64Array,
  second: number,
  side: "left" | "right",
  known?: ReadonlyMap<number, readonly number[]>,
): ReadonlyMap<number, readonly number[]> {
  return new Map(
    one.clamps.map(({ piece, mover, rigid, shift, turn }) => {
      if (known && mover >= 0) return [piece, known.get(piece)!];
      const frame: Float64Array = mover >= 0
        ? readMover(one.movers[mover], null, second, side)
        : readRigidFrame(one, states, rigid, second, shift, side);
      return [piece, multiplyTurns(readFrameTurn(frame), turn)];
    }),
  );
}
