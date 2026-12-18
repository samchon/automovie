import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanTouch,
} from "@automovie/interface";

import { HUMAN_TOUCH_EFFECTORS } from "./HUMAN_TOUCH_EFFECTORS";
import { locateTouch } from "./locateTouch";

/**
 * Name the hand that touches, or the rule that picks it: the holder of the
 * prop, the other hand for a region of the performer's own arm, the dominant
 * hand for their midline and otherwise the hand that reaches with less strain.
 *
 * @param own The touched region of the performer's own body, if any.
 */
export function touchingHand(
  params: IAutoMovieMotionHumanTouch.IParams,
  own: AutoMovieHumanoidRegion | undefined,
): AutoMovieHumanSide | IAutoMovieMotionHumanSideRule {
  if (params.hand !== undefined) return params.hand;
  if (params.prop !== undefined) return { type: "holder", prop: params.prop };
  if (own !== undefined) {
    const arm: AutoMovieHumanSide | undefined = armOf(own);
    if (arm !== undefined) return arm === "left" ? "right" : "left";
    if (!/(Left|Right)$/.test(own)) return { type: "dominant", limb: "hand" };
  }
  return {
    type: "strain",
    goal: {
      goal: {
        effector: {
          type: "hand",
          side: "right",
          surface: HUMAN_TOUCH_EFFECTORS[params.effector ?? "palm"].surface,
        },
        target: locateTouch(params.target, params.site, "right"),
        align: "contact",
      },
      leftTarget: locateTouch(params.target, params.site, "left"),
    },
  };
}

/** The side of the arm a region lies on; none off the arms. */
function armOf(region: AutoMovieHumanoidRegion): AutoMovieHumanSide | undefined {
  const [, side]: readonly (string | undefined)[] =
    /^(?:upperArm|elbow|forearm|wrist|palm|handBack|thumb|index|middle|ring|little)\w*(Left|Right)$/.exec(
      region,
    ) ?? [];
  return side === undefined ? undefined : side === "Left" ? "left" : "right";
}
