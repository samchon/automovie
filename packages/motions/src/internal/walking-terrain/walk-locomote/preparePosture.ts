import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareCarryHumanArmSwing } from "../../arm-trajectory/swing/prepareCarryHumanArmSwing";
import { prepareWalkPoleCarriageWrite } from "../../locomotion/prepareWalkPoleCarriageWrite";
import { prepareWalkPosture } from "../../locomotion/prepareWalkPosture";
import type { IWalkTempoPlan } from "../../walk-tempo/IWalkTempoPlan";

/**
 * The take's posture at a second, its arms carried and its long props held. A
 * long held prop is carried tip raised ahead, lowered to a plant the walk is cut
 * into (`walkPoleCarriage`).
 */
export function preparePosture(
  unswung: ReturnType<typeof prepareWalkPosture>,
  full: ReturnType<ReturnType<typeof prepareWalkPosture>>,
  carry: ReturnType<typeof prepareCarryHumanArmSwing>,
  hold: ReturnType<typeof prepareWalkPoleCarriageWrite>,
): Pick<IWalkTempoPlan, "posture" | "preparePosture"> {
  function held(
    read: ReturnType<ReturnType<typeof prepareWalkPosture>>,
  ): IWalkTempoPlan["posture"] {
    return (t, _projection, _evaluation, film): IAutoMovieMotionHumanPosture =>
      hold(carry(read(t, film)), t);
  }
  return {
    posture: held(full),
    preparePosture: (channels: readonly AutoMovieMotionHumanChannel[]) => {
      const legs: AutoMovieHumanSide[] = [];
      if (channels.includes("leftLeg")) legs.push("left");
      if (channels.includes("rightLeg")) legs.push("right");
      const read: ReturnType<typeof unswung> = unswung(legs, channels);
      return channels.includes("leftArm") || channels.includes("rightArm")
        ? held(read)
        : (t, _projection, _evaluation, film): IAutoMovieMotionHumanPosture =>
            read(t, film);
    },
  };
}
