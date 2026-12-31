import { STATE } from "../free-flight/STATE";
import { solveInertia } from "../free-flight/solveInertia";
import { turnInertia } from "../free-flight/turnInertia";
import { FRAME } from "../influence/FRAME";
import { listJumps } from "../influence/listJumps";
import { turnVector } from "../influence/turnVector";
import { writeAttitude } from "../influence/writeAttitude";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseState } from "./ILooseState";
import { MOMENTA } from "./MOMENTA";
import { SAME } from "./SAME";

/**
 * Turn each rigid body on as its angular momentum tells, where what moves inside it jumps.
 *
 * A link that is set in motion at one second pushes the rest of its body the other way. Nothing from
 * outside acts there, so the centre of mass keeps its speed and all of the body its angular momentum.
 *
 * @param state The state with the momenta from before that second.
 * @returns The thirteen numbers of each body, the same list when nothing jumps.
 */
export function keepTurning(
  { rigids, shifts }: ILooseCase,
  state: ILooseState,
  second: number,
): Float64Array {
  const jumping: ReadonlySet<number> = new Set(
    shifts.flatMap(
      ({ rigid, move }) => (listJumps(move, second - SAME, second + SAME).some(
        (jump) => Math.abs(jump - second) <= SAME,
      )
        ? [rigid]
        : []),
    ),
  );
  if (jumping.size === 0) return state.rigids;
  const out: Float64Array = state.rigids.slice();
  for (const number of jumping) {
    const at: number = STATE * number;
    const own: Float64Array = new Float64Array(15);
    const frame: Float64Array = new Float64Array(FRAME);
    rigids[number].shape.read(second, own);
    writeAttitude(out[at + 3], out[at + 4], out[at + 5], out[at + 6], frame, 3);
    const inner: readonly number[] = turnVector(
      frame,
      { x: own[12], y: own[13], z: own[14] },
      1,
    );
    out.set(
      solveInertia(
        turnInertia(own, 6, frame.subarray(3, 12)),
        inner.map(
          (value, axis) => state.momenta[MOMENTA * number + axis] - value,
        ),
      ),
      at + 10,
    );
  }
  return out;
}
