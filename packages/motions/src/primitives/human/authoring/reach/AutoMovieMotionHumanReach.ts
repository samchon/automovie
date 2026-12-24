import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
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

import { skinPlace } from "../../../../internal/gesture/skinPlace";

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
 * - `face` visits a place on the performer's own face, `wipe` draws over it and
 *   `drink` tips a held vessel at the mouth.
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

  /** The inputs of {@link meet}. */
  export type IMeet<Instant extends string> =
    & Omit<IAutoMovieMotionHumanReach.IMeet<Instant>, "contact">
    & (
      | {
          /** Palm to palm, or index tip to index tip. */
          contact: "palms" | "fingertips";
          over?: never;
        }
      | {
          /** One palm on the back of the other hand. */
          contact: "clasp";

          /** The hand that lies over the other one. */
          over: AutoMovieHumanSide;
        }
    );

  /**
   * Bring both hands to one site in front of the body.
   *
   * @param props The instants, the site, which surfaces meet and, for a clasp, the
   *   hand that lies over the other one.
   */
  export function meet<Instant extends string>(
    props: IMeet<Instant>,
  ): IAutoMovieMotionHumanPartReachBoth<Instant> {
    const { site, contact, times }: IMeet<Instant> = props;
    const tips: boolean = contact === "fingertips";
    const clasp: boolean = contact === "clasp";
    // The hand over the other follows it. Palms and fingertips meet the same either way.
    const over: AutoMovieHumanSide = props.over ?? "right";
    const under: AutoMovieHumanSide = over === "left" ? "right" : "left";
    const [back, tip, palm] = under === "left"
      ? (["handBackLeft", "indexTipLeft", "palmLeft"] as const)
      : (["handBackRight", "indexTipRight", "palmRight"] as const);
    // The site's +X is the body's left, so the left surface faces its -X and the right one its +X.
    const inward: IAutoMovieMotionFrameTarget = {
      type: "aimed",
      at: site,
      toward: {
        type: "offset",
        of: site,
        transform: {
          position: { x: under === "left" ? -1 : 1, y: 0, z: 0 },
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
    const first: IAutoMovieMotionHumanPartReachArm<Instant>["props"] = {
      ...window,
      side: under,
      stages: [
        {
          type: "goal",
          goal: {
            effector: {
              type: "hand",
              side: under,
              surface: clasp ? "handBack" : tips ? "indexTip" : "palm",
            },
            target: clasp ? site : inward,
            align: "frame",
          },
          ...held,
        },
      ],
    };
    const second: IAutoMovieMotionHumanPartReachArm<Instant>["props"] = {
      ...window,
      side: over,
      stages: [
        {
          type: "goal",
          goal: {
            effector: {
              type: "hand",
              side: over,
              surface: tips ? "indexTip" : "palm",
            },
            target: { type: "site", site: clasp ? back : tips ? tip : palm },
            align: "contact",
          },
          ...held,
        },
      ],
    };
    return {
      type: "reachBoth",
      props: under === "left"
        ? { left: first, right: second }
        : { left: second, right: first },
    };
  }

  /** The inputs of {@link wrap}. */
  export interface IWrap<
    Instant extends string,
  > extends IAutoMovieMotionHumanReach.IWrap<Instant> {
    /** The region of the partner the palm lies on, such as one side of the chest. */
    on: AutoMovieHumanoidRegion;
  }

  /**
   * Wrap one arm round a partner from behind, its palm on a region of the
   * partner. The arm goes round the partner's flank on its own side.
   *
   * @param props The partner, the region, the arm and the instants.
   */
  export function wrap<Instant extends string>(
    props: IWrap<Instant>,
  ): IAutoMovieMotionHumanPartReachArm<Instant> {
    const { partner, on: region, side, time, end, back, clearance }: IWrap<Instant> = props;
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

  /** The inputs of {@link face}. */
  export type IFace<Instant extends string> =
    & Omit<IAutoMovieMotionHumanReach.IFace<Instant>, "phases">
    & Pick<IWipe<Instant>, "stroke">;

  /**
   * Bring one hand or its held prop to a region of the face.
   *
   * `touch` meets the region with the index tip, `cover` with the palm and
   * `wipe` draws the palm or the prop across it once, as {@link wipe} does.
   * `drink` brings a vessel's rim to the region and holds it there upright; use
   * {@link drink} to tip it. `phone` lays the prop's `screen` site on an ear.
   * Without a prop, `drink` and `phone` are mimed.
   *
   * @param props The instants, the hand, the region, the contact, the prop and
   *   the wipe's way.
   */
  export function face<Instant extends string>(
    { contact, stroke, ...props }: IFace<Instant>,
  ): IAutoMovieMotionHumanPartReachFace<Instant> | IAutoMovieMotionHumanPartReachArm<Instant | "end"> {
    if (contact === "wipe")
      return wipe<Instant>({ ...props, ...(stroke === undefined ? {} : { stroke }) });
    const grip: boolean = props.prop !== undefined ||
      contact === "phone" ||
      contact === "drink";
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

  /** The inputs of {@link wipe}. */
  export interface IWipe<Instant extends string> {
    /** The hand. */
    side: AutoMovieHumanSide;

    /** The region of the performer's own head that is wiped. */
    region: AutoMovieHumanoidRegion;

    /** The hand or the prop arrives at the first place. */
    start: Instant;

    /** It leaves from the last place; the action's end when absent. */
    end?: Instant;

    /**
     * The first and the last place, along the skin from the region. When absent,
     * the hand is drawn over half its own breadth toward its own side, so that
     * the palm covers the region at both ends.
     */
    stroke?: Readonly<Record<"from" | "to", skinPlace.IOffset>>;

    /** A held cloth or tool that wipes instead of the palm; none when absent. */
    prop?: string;

    /** The prop's working site, +Y out of it; the prop's own origin when absent. */
    site?: string;
  }

  /**
   * Draw the palm or a held prop once over a region of the performer's own head.
   *
   * It lies on the first place at `start`, on the last one at `end`, and moves
   * from one to the other between them.
   *
   * @param props The hand, the region, the instants, the way and the prop.
   * @todo Waits for a path stated on a surface. Both places lie on the plane that
   *   touches the skin at the region today, so a long way over a round head
   *   leaves the skin in the middle.
   */
  export function wipe<Instant extends string>(
    props: IWipe<Instant>,
  ): IAutoMovieMotionHumanPartReachArm<Instant | "end"> {
    const { side, region, start, end, prop, site } = props;
    const { from, to }: Readonly<Record<"from" | "to", skinPlace.IOffset>> = props.stroke ?? (side === "right"
      ? { from: { left: { shares: { handBreadth: -0.25 } } }, to: { left: { shares: { handBreadth: 0.25 } } } }
      : { from: { left: { shares: { handBreadth: 0.25 } } }, to: { left: { shares: { handBreadth: -0.25 } } } });
    const at = (offset: skinPlace.IOffset): IAutoMovieMotionHumanEffectorGoal => ({
      effector: prop === undefined
        ? { type: "hand", side, surface: "palm" }
        : { type: "held", prop, ...(site === undefined ? {} : { site }) },
      target: skinPlace(region, offset),
      align: "contact",
      track: "live",
      // A flat face may turn on the skin it lies on.
      freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 } },
    });
    return {
      type: "reachArm",
      props: {
        side,
        // The open palm lies flat on the skin.
        ...(prop === undefined ? { shape: "flat" as const } : {}),
        stages: [
          { type: "goal", start, goal: at(from) },
          { type: "goal", start: end ?? "end", goal: at(to) },
        ],
        ...(end === undefined ? {} : { back: "end" }),
      },
    };
  }

  /** The inputs of {@link drink}. */
  export interface IDrink<Instant extends string> {
    /** The hand that holds the vessel. */
    side: AutoMovieHumanSide;

    /** The held vessel. */
    prop: string;

    /**
     * The site on the rim that is drunk from: +Y up out of the vessel and +Z away
     * from its middle.
     */
    site: string;

    /** How far the rim is ahead of the mouth; none when absent. */
    ahead?: IAutoMovieMotionFrameTargetProportional.ILength;

    /** The upright rim is at the mouth. */
    start: Instant;

    /** How the vessel is tipped at the mouth. */
    tip: {
      /** The vessel is tipped. */
      start: Instant;

      /** It begins to come upright again. */
      end: Instant;

      /**
       * How far its top leans toward the performer, degrees.
       *
       * @exclusiveMinimum 0
       * @maximum 180
       */
      degrees: number;
    };

    /** The vessel is upright again and leaves the mouth. */
    end: Instant;
  }

  /**
   * Drink from a held vessel: bring its rim to the mouth, tip it about the rim,
   * bring it upright and take it away.
   *
   * The rim stays at the mouth from `start` to `end` and follows the head. The
   * head itself does not move; tip it with `AutoMovieMotionHumanBend`. The level
   * in the vessel does not change.
   *
   * @param props The vessel, its rim, the tip and the instants.
   * @todo Waits for a contact that stays while the held thing turns about it. The
   *   compiler carries the wrist between two attitudes instead, so that the rim
   *   leaves the mouth by some millimetres on the way.
   */
  export function drink<Instant extends string>(
    props: IDrink<Instant>,
  ): IAutoMovieMotionHumanPartReachArm<Instant | "end"> {
    const { side, prop, site, ahead, start, tip, end } = props;
    const mouth: IAutoMovieMotionFrameTarget = { type: "site", site: "mouth" };
    const rim = (degrees: number): IAutoMovieMotionHumanEffectorGoal => ({
      effector: { type: "held", prop, site },
      target: {
        type: "proportional",
        of: { type: "link", link: "head" },
        axes: "heading",
        x: { from: mouth },
        y: { from: mouth },
        z: { from: mouth, ...ahead },
        // The rim's outward side faces the performer, and its top leans that way.
        yaw: 180,
        pitch: degrees,
      },
      align: "frame",
      track: "live",
    });
    return {
      type: "reachArm",
      props: {
        side,
        stages: [
          { type: "goal", start, goal: rim(0) },
          {
            type: "goal",
            start: tip.start,
            end: tip.end,
            goal: rim(tip.degrees),
          },
          { type: "goal", start: end, goal: rim(0) },
        ],
        back: "end",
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
   * @todo Waits for a passage through a rim that is proved clear for the whole
   *   limb. The compiler refuses every threading today.
   */
  export function thread<Instant extends string>(
    props: IAutoMovieMotionHumanPartReachThread<Instant>["props"],
  ): IAutoMovieMotionHumanPartReachThread<Instant> {
    return { type: "reachThread", props };
  }

  /**
   * Reach with an open palm, hold it on its target and return by the same way.
   *
   * To close a hand on a partner's, reach with {@link arm} and close it with
   * `AutoMovieMotionHumanMeeting.clasp`.
   *
   * @param props The hand, the palm's target and the instants.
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
   * @todo Waits for a place where a shell taken off goes. The compiler refuses the
   *   direction `off`.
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
