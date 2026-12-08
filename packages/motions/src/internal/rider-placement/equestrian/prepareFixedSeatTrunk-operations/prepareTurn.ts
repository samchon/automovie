import { ZERO_TUPLE } from "../../../reference-frames/ZERO_TUPLE";
import type { FixedSeatJoints } from "../FixedSeatJoints";
import type { Trunk } from "./Trunk";

/**
 * Prepare the setting of one coordinate without changing the caller's tuple.
 */
export function prepareTurn(
  bone: Trunk,
  index: number,
): (joints: FixedSeatJoints, degrees: number) => void {
  return (joints: FixedSeatJoints, degrees: number): void => {
    const row: [number, number, number] = [...(joints[bone] ?? ZERO_TUPLE)];
    row[index] = degrees;
    joints[bone] = row;
  };
}
