import type { ILooseCase } from "./ILooseCase";
import { multiplyTurns } from "./multiplyTurns";
import { readFrameTurn } from "./readFrameTurn";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";

/**
 * Read the attitudes that links give to the pieces that they carry, by piece.
 *
 * @param states Thirteen numbers for each rigid body.
 */
export function readClamps(
  one: ILooseCase,
  states: Float64Array,
  second: number,
  side: "left" | "right",
): ReadonlyMap<number, readonly number[]> {
  return new Map(
    one.clamps.map(({ piece, mover, rigid, shift, turn }) => {
      const frame: Float64Array = mover >= 0
        ? readMover(one.movers[mover], null, second, side)
        : readRigidFrame(one, states, rigid, second, shift, side);
      return [piece, multiplyTurns(readFrameTurn(frame), turn)];
    }),
  );
}
