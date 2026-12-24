import type { PhysicalBalanceTypes as B } from "../../physics/dynamics/PhysicalBalanceTypes";
import { preparePhysicalDisturbanceFollowPiece } from "../physical-disturbance/preparePhysicalDisturbanceFollowPiece";
import { preparePhysicalDisturbanceFollowSpan } from "../physical-disturbance/preparePhysicalDisturbanceFollowSpan";
import { preparePhysicalDisturbanceFollowSwing } from "../physical-disturbance/preparePhysicalDisturbanceFollowSwing";
import { preparePhysicalDisturbanceFollowSwingAt } from "../physical-disturbance/preparePhysicalDisturbanceFollowSwingAt";
import type { IRecordedDisturbance } from "./IRecordedDisturbance";

/** Rebind numerical readers once after transport without rerunning the planner. */
export function bindDisturbance(
  record: IRecordedDisturbance,
): B.IPrepareDisturbanceSpanResult {
  const { input, contacts, end, branches, footstep } = record;
  const swings = record.swings.map(preparePhysicalDisturbanceFollowSwing);
  const pieces = record.pieces.map((piece) =>
    preparePhysicalDisturbanceFollowPiece(piece, input.omega),
  );
  const feet = input.feet.map(({ frame, bone }, place) => {
    const leaving = swings.find((swing) => swing.limb === place)?.start ?? Infinity;
    const at = preparePhysicalDisturbanceFollowSwingAt(swings, place, bone);
    return (t: number) => leaving < t ? at(t).position : frame.origin;
  });
  return preparePhysicalDisturbanceFollowSpan({
    input,
    branches,
    footstep,
    end,
    pieces,
    contacts,
    feet,
  });
}
