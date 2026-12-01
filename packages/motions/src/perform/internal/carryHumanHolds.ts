import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { readHumanFrame } from "./readHumanFrame";

/*
 * Keep, for each prop an action took hold of, the holding arm and hand as that
 * action leaves them, which later actions carry; a prop held from the film's
 * start keeps the standing posture's.
 */
export function carryHumanHolds(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  index: number,
): void {
  const placed: readHumanFrame.IPerson = {
    ...person,
    segments: person.segments.slice(0, index + 1),
  };
  for (const held of person.holds)
    if (held.source?.entry === segment.entry)
      held.carry = carried(
        readHumanFrame(placed, Math.max(held.from, segment.end)).posture,
        held.side,
      );
    else if (held.source === undefined)
      held.carry = carried(person.initial, held.side);
}

/*
 * A holding arm's and hand's joints in a posture.
 */
function carried(
  posture: IAutoMovieMotionHumanPosture,
  side: IAutoMovieMotionHumanSegment.IHeld["side"],
): IAutoMovieMotionHumanPosture["joints"] {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[])
    if ([`${side}Arm`, `${side}Hand`].includes(motionHumanChannel(bone)))
      joints[bone] = posture.joints[bone]!;
  return joints;
}
