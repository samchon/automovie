import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { composeHumanSegment } from "./composeHumanSegment";
import { readHumanFrame } from "./readHumanFrame";

/*
 * Compose a person's placed actions again after a placement, a layer or a stop
 * changed them, each in film order, so a hold is carried as the action that
 * took it leaves it.
 */
export function composeHumanPerson(
  person: IAutoMovieMotionHumanSegment.IPerson,
): void {
  person.segments.forEach(
    (segment: IAutoMovieMotionHumanSegment, index: number): void => {
      segment.composed = composeHumanSegment(person, segment);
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
    },
  );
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
    if (
      [`${side}Arm`, `${side}Hand`].includes(motionHumanChannel(bone))
    )
      joints[bone] = posture.joints[bone]!;
  return joints;
}
