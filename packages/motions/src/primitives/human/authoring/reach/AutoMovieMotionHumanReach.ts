import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartReachBoth,
  IAutoMovieMotionHumanPartReachFace,
  IAutoMovieMotionHumanPartReachLeg,
  IAutoMovieMotionHumanPartReachOpenPalmReturn,
  IAutoMovieMotionHumanPartReachOverHead,
  IAutoMovieMotionHumanPartReachPoint,
  IAutoMovieMotionHumanPartReachThread,
  IAutoMovieMotionHumanPartSided,
  IAutoMovieMotionHumanPartStrike,
  IAutoMovieMotionHumanPhasesEffectorTravel,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

/**
 * Declares where an arm or a leg goes, when, and what it keeps clear of.
 *
 * Each function returns one operation. Bind it as an operand of a composition
 * whose clock names the operation's instants. The compiler finds the limb's
 * path, recruits the body where `recourse` allows it and refuses a goal out of
 * reach.
 *
 * - `arm` or `both` brings a hand, an elbow, a forearm or a held prop's point to
 *   a place.
 * - `leg` places a foot, a knee or a shin off the ground. A foot that bears
 *   weight is planted with `AutoMovieMotionHumanFoot`.
 * - `strike` meets a goal at speed.
 * - `AutoMovieMotionHumanGrip` closes the hand on an object and
 *   `AutoMovieMotionHumanHand` shapes it without moving the arm.
 *
 * @example
 *   // Lay the right palm on a table for a second and return to rest.
 *   const approach: IAutoMovieMotionHumanPhases.Length = {
 *     type: "aimed",
 *     reach: AutoMovieMotionHumanReach.travel({ limb: "rightArm", side: "right", target }),
 *     target: 0,
 *   };
 *   const palm = AutoMovieMotionHumanReach.arm<"approach" | "hold" | "back" | "end">({
 *     side: "right",
 *     stages: [
 *       {
 *         type: "goal",
 *         goal: {
 *           effector: { type: "hand", side: "right", surface: "palm" },
 *           target,
 *           align: "contact",
 *         },
 *         start: "hold",
 *         end: "back",
 *       },
 *     ],
 *     back: "end",
 *     recourse: ["lean"],
 *   });
 */
export namespace AutoMovieMotionHumanReach {
  /**
   * Move an arm through its stages: goals reached and held, strokes repeated and
   * paths traced.
   *
   * The arm leaves its entry at `start` and returns to it by `back`, or stays at
   * the last stage when `back` is absent. A hand on the performer's own body, a
   * partner or a moving prop stays on it while it moves.
   *
   * @param props The arm, its stages and instants, the body it may recruit and
   *   what it keeps clear of.
   */
  export function arm<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachArm<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachArm<Instant> {
    return { type: "reachArm", props };
  }

  /**
   * Move both arms together. One hand's goal may lie on the other arm, as in
   * crossed arms, and then stays on it.
   *
   * @param props The stages of each arm.
   */
  export function both<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachBoth<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachBoth<Instant> {
    return { type: "reachBoth", props };
  }

  /**
   * Bring both hands to one site in front of the body.
   *
   * @param props The instants, the site and which surfaces meet.
   */
  export function meet<Instant extends string>(
    props: IAutoMovieMotionHumanReach.IMeet<Instant>,
  ): IAutoMovieMotionHumanPartReachBoth<Instant> {
    const { site, contact, times }: IAutoMovieMotionHumanReach.IMeet<Instant> = props;
    const tips: boolean = contact === "fingertips";
    const clasp: boolean = contact === "clasp";
    // The site's +X is the body's left, so the left surface faces its -X.
    const inward: IAutoMovieMotionFrameTarget = {
      type: "aimed",
      at: site,
      toward: {
        type: "offset",
        of: site,
        transform: {
          position: { x: -1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      roll: site,
    };
    const window: Pick<IAutoMovieMotionHumanReach.IArm<Instant>, "shape"> &
      Partial<Pick<IAutoMovieMotionHumanReach.IArm<Instant>, "back">> = {
      shape: tips ? "point" : "flat",
      ...(times.back === undefined ? {} : { back: times.back }),
    };
    const held: { start: Instant; end?: Instant } = {
      start: times.contact,
      ...(times.release === undefined ? {} : { end: times.release }),
    };
    return {
      type: "reachBoth",
      props: {
        left: {
          ...window,
          side: "left",
          stages: [
            {
              type: "goal",
              goal: {
                effector: {
                  type: "hand",
                  side: "left",
                  surface: clasp ? "handBack" : tips ? "indexTip" : "palm",
                },
                target: clasp ? site : inward,
                align: "frame",
              },
              ...held,
            },
          ],
        },
        right: {
          ...window,
          side: "right",
          stages: [
            {
              type: "goal",
              goal: {
                effector: {
                  type: "hand",
                  side: "right",
                  surface: tips ? "indexTip" : "palm",
                },
                target: {
                  type: "site",
                  site: clasp ? "handBackLeft" : tips ? "indexTipLeft" : "palmLeft",
                },
                align: "contact",
              },
              ...held,
            },
          ],
        },
      },
    };
  }

  /**
   * Wrap one arm round a partner from behind, its palm on the chest on the same
   * side. The arm goes round the partner's flank.
   *
   * @param props The partner, the arm and the instants.
   */
  export function wrap<Instant extends string>(
    props: IAutoMovieMotionHumanReach.IWrap<Instant>,
  ): IAutoMovieMotionHumanPartReachArm<Instant> {
    const { partner, side, time, end, back, clearance }: IAutoMovieMotionHumanReach.IWrap<Instant> = props;
    const region: AutoMovieHumanoidRegion =
      side === "left" ? "chestLeft" : "chestRight";
    return {
      type: "reachArm",
      props: {
        side,
        shape: "flat",
        stages: [
          {
            type: "goal",
            goal: {
              effector: { type: "hand", side, surface: "palm" },
              target: { type: "site", entity: partner, site: region },
              align: "contact",
            },
            start: time,
            ...(end === undefined ? {} : { end }),
          },
        ],
        ...(back === undefined ? {} : { back }),
        keep: {
          subjects: [{ type: "performer", subject: partner }],
          onPartner: { kind: "person", subject: partner, region },
          ...(clearance === undefined ? {} : { clearance }),
        },
      },
    };
  }

  /**
   * Bring one hand or its held prop to a region of the face.
   *
   * `touch` meets the region with the index tip, `cover` with the palm and
   * `wipe` draws the palm across it once. `drink` brings a vessel's rim to the
   * mouth and tips the head. `phone` lays the prop's `screen` site on an ear.
   * Without a prop, `drink` and `phone` are mimed.
   *
   * @param props The instants, the hand, the region, the contact and the prop.
   */
  export function face<Instant extends string>(
    { contact, ...props }: Omit<IAutoMovieMotionHumanReach.IFace<Instant>, "phases">,
  ): IAutoMovieMotionHumanPartReachFace<Instant> {
    const grip: boolean = props.prop !== undefined || contact === "phone" || contact === "drink";
    return {
      type: "reachFace",
      props: {
        ...props,
        surface: grip ? "grip" : contact === "touch" ? "indexTip" : "palm",
        bearing: !grip,
        oppose: contact === "phone",
      },
    };
  }

  /**
   * Point at a target out of touch, the index finger in line with it, then relax.
   * The finger follows a target that moves.
   *
   * @param props The instants, the hand and the target.
   */
  export function point<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachPoint<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachPoint<Instant> {
    return { type: "reachPoint", props };
  }

  /**
   * Pass a limb through a garment opening, or withdraw it with `off`.
   *
   * The limb crosses the opening at `times.opening` and is through by
   * `times.clear`. Declare one per opening.
   *
   * @param props The instants, the limb, the garment, the opening, the direction
   *   and the hand that holds the opening.
   */
  export function thread<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachThread<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachThread<Instant> {
    return { type: "reachThread", props };
  }

  /**
   * Reach with an open palm, hold it on its target and return by the same way.
   *
   * With `clasp` the fingers close on a partner's hand after the palms meet and
   * open before they part, and `clasp.pump` raises and lowers the joined hands.
   *
   * @param props The hand, the palm's target, the instants and the clasp.
   */
  export function openPalmReturn<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachOpenPalmReturn<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachOpenPalmReturn<Instant> {
    return { type: "reachOpenPalmReturn", props };
  }

  /**
   * Put a rigid shell on a head, take one off, or lower a neck loop over a
   * partner's head.
   *
   * @param props The instants, the prop and where it is worn.
   */
  export function overHead<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachOverHead<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachOverHead<Instant> {
    return { type: "reachOverHead", props };
  }

  /**
   * Drive a point of the body through a target at speed, then return it.
   *
   * @param props The striking point, its target, the speed and the instants.
   */
  export function strike<Instant extends string>(
    props: IAutoMovieMotionHumanPartStrike<Instant>["props"],
  ): IAutoMovieMotionHumanPartStrike<Instant> {
    return { type: "strike", props };
  }

  /**
   * Move a leg through its stages. The other leg keeps its support.
   *
   * To rest an ankle on the other knee, give a goal on that thigh.
   *
   * @param props The leg, its stages, the knee's bend and the instants.
   */
  export function leg<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachLeg<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachLeg<Instant> {
    return { type: "reachLeg", props };
  }

  /**
   * Perform an operation with the side that a rule picks, such as the hand that a
   * goal strains less or the one that holds a prop.
   *
   * @param by What decides the side. Operations that share this
   *   object take the same side.
   * @param left The operation when the left side acts.
   * @param right The operation when the right side acts.
   */
  export function side<Instant extends string>(
    by: IAutoMovieMotionHumanSideRule,
    left: IAutoMovieMotionHumanPartSided<Instant>["left"],
    right: IAutoMovieMotionHumanPartSided<Instant>["right"],
  ): IAutoMovieMotionHumanPartSided<Instant> {
    return { type: "sided", by, left, right };
  }

  /**
   * State the distance from an effector's entry to its goal, for a phase timed as
   * an `aimed` or `transport` movement.
   *
   * @param props The limb, the effector and the goal's target.
   */
  export function travel(
    props: Omit<IAutoMovieMotionHumanPhasesEffectorTravel, "type">,
  ): IAutoMovieMotionHumanPhasesEffectorTravel {
    return { type: "effector", ...props };
  }
}
