import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHandReach } from "../../../everyday/internal/prepareHandReach";
import { prepareSeatedFlatHand } from "../../seated-placement/prepareSeatedFlatHand";
import { prepareThighSkin } from "../../../everyday/internal/prepareThighSkin";

/*
 * Prepare thigh-local rays and the flat palms' geometry for a seated shift. The
 * placed posture changes by translating its root and fitting its planted legs.
 * Thigh motion transports the same skin point, and the arm's changing world
 * rotation only changes the direction of a hand-local support query.
 */
export function prepareSeatedPalms(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanPosture,
): Record<AutoMovieHumanSide, IPalm> {
  const local: IAutoMovieMotionHumanPosture = {
    ...entry,
    root: { x: 0, y: 0, z: 0 },
    limbs: {},
  };
  return { left: prepare("left"), right: prepare("right") };

  /*
   * Read the thigh and fixed palm geometry once for the named side.
   */
  function prepare(side: AutoMovieHumanSide): IPalm {
    return {
      skin: prepareThighSkin(body, side),
      reach: prepareHandReach(
        body,
        side,
        "palm",
      )(prepareSeatedFlatHand(body, side)(local, 1)),
    };
  }
}

/*
 * The thigh intersection and hand support function in their own rigid
 * coordinates.
 */
interface IPalm {
  /*
   * Put the fixed skin hit onto a current resolved thigh bone.
   */
  readonly skin: ReturnType<typeof prepareThighSkin>;

  /*
   * Depth of the flat hand past its palm along a world direction at a world
   * rotation of the hand, metres.
   */
  readonly reach: ReturnType<ReturnType<typeof prepareHandReach>>;
}
