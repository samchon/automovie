import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { contactPlay } from "../../../internal/play/contactPlay";
import { handGoal } from "../../../internal/social-act/handGoal";
import type { AutoMovieMotionHumanGroup } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanGroup";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanSocial } from "./AutoMovieMotionHumanSocial";

/** Getting a casualty out of danger. */
export namespace AutoMovieMotionHumanEmergency {
  /**
   * A carry on the shoulders or a two-person seat, on the shared load keys.
   *
   * @todo The compiler lacks a body that two others carry at once: it refuses `second` of the
   *   partners. The two-person seat then plays as stated.
   */
  export interface ICarriedRescue {
    style: "firemanCarry" | "twoPersonSeatCarry";
    carry: AutoMovieMotionHumanGroup.ICarry;
  }

  /** A drag by the underarms, the casualty's heels trailing. */
  export interface IDraggedRescue extends contactPlay.Timing {
    style: "underarmDrag";
    rescuer: { performer: string; action: string };
    casualty: { performer: string; action: string };
    /** The casualty's underarm sites each hand grips. */
    sites: { left: string; right: string };
    /** The rescuer's backward route; `hold` is the dragging seconds. */
    route: IAutoMovieMotionHumanBase.IRoute;
    /**
     * Degrees the rescuer leans back against the weight.
     *
     * @todo The compiler lacks the load of a grip on another body. The lean then follows from
     *   the weight that the two grips pull along.
     */
    leanDegrees: number;
  }

  /**
   * Carry or drag a casualty. The carried styles take the shared carry's bearers
   * and its lift, hold and set-down seconds.
   */
  export function rescueCarry(
    props: ICarriedRescue | IDraggedRescue,
  ): readonly IAutoMovieMotionHumanPlay[] {
    if (props.style !== "underarmDrag")
      return AutoMovieMotionHumanSocial.carry(props.carry);
    const { rescuer, casualty, sites } = props;
    const participants = [
      { ...rescuer, role: "rescuer" },
      { ...casualty, role: "casualty" },
    ];
    return [
      contactPlay(
        "rescueCarry",
        props,
        [
          handGoal({
            side: "left",
            surface: "grip",
            align: "contact",
            touch: true,
            target: {
              type: "site",
              entity: casualty.performer,
              site: sites.left,
            },
            start: "drag",
            end: "release",
          }),
          handGoal({
            side: "right",
            surface: "grip",
            align: "contact",
            touch: true,
            target: {
              type: "site",
              entity: casualty.performer,
              site: sites.right,
            },
            start: "drag",
            end: "release",
          }),
          AutoMovieMotionHumanTrunk.lean({
            toward: { type: "heading", azimuth: 180 },
            angle: props.leanDegrees,
            start: "drag",
            end: "release",
          }),
          AutoMovieMotionHumanBase.travel({
            ...props.route,
            start: "drag",
            end: "release",
          }),
        ],
        "drag",
        "release",
        { role: "rescuer", participants },
      ),
      contactPlay(
        "rescueCarry",
        props,
        [
          AutoMovieMotionHumanMeeting.link({
            role: "follow",
            partner: rescuer.performer,
            anchor: rescuer.action,
            start: "drag",
            end: "release",
            holds: [
              {
                kind: "bear",
                effector: { type: "back" },
                on: { type: "site", entity: rescuer.performer, site: "abdomen" },
              },
            ],
          }),
        ],
        "drag",
        "release",
        { role: "casualty", participants },
      ),
    ];
  }
}
