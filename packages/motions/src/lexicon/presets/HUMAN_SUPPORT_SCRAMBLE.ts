import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { GET_UP_POSES } from "../../internal/floor-support/recovery/GET_UP_POSES";
import { HumanSupportContacts } from "./HumanSupportContacts";
import { HumanSupportScrambleData } from "./HumanSupportScrambleData";

/*
 * The scramble preset: up onto a ledge, the palms on its top half a forearm and
 * hand's length in from the edge, a knee set onto the top just inside the edge, the other foot up
 * beside it while the hands still bear. Release the hands over the supported
 * knee and foot before standing on both feet.
 */
export const HUMAN_SUPPORT_SCRAMBLE: IAutoMovieMotionHumanSupport.IPreset =
  createScramble();

function createScramble(): IAutoMovieMotionHumanSupport.IPreset {
  /*
   * The knee pad bears inside the top rather than on its edge. All three bearing
   * phases share the same place so the knee stays down through hand release.
   */
  const rightKnee: IAutoMovieMotionHumanSupport.IContact =
    HumanSupportContacts.on("rightKnee", 0.1);
  return {
    stances: [
      {
        contacts: [
          ...HumanSupportContacts.FEET,
          HumanSupportContacts.on("leftHand", 0.5),
          HumanSupportContacts.on("rightHand", 0.5),
        ],
      },
      {
        contacts: [
          HumanSupportContacts.FEET[0]!,
          HumanSupportContacts.on("leftHand", 0.5),
          HumanSupportContacts.on("rightHand", 0.5),
          rightKnee,
        ],
        prefer: HumanSupportScrambleData.HALF_KNEEL,
      },
      {
        contacts: [
          HumanSupportContacts.on("leftHand", 0.5),
          HumanSupportContacts.on("rightHand", 0.5),
          rightKnee,
          HumanSupportContacts.on("leftFoot", 0.5),
        ],
        prefer: HumanSupportScrambleData.HALF_KNEEL,
      },
      {
        contacts: [rightKnee, HumanSupportContacts.on("leftFoot", 0.5)],
        prefer: HumanSupportScrambleData.HALF_KNEEL,
        free: ["leftHand", "rightHand"],
        duration: 0.25,
        event: "handsFree",
      },
      {
        contacts: [
          HumanSupportContacts.on("leftFoot", 0.5),
          HumanSupportContacts.on("rightFoot", 0.5),
        ],
        prefer: GET_UP_POSES.stood,
        duration: 0.75,
        event: "stance3",
      },
    ],
  };
}
