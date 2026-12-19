import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { sightLine } from "../../internal/aimed-line/sightLine";
import { sightTarget } from "../../internal/aimed-line/sightTarget";
import { performLayered } from "../../internal/layered-action/performLayered";
import { actWithSide } from "../../internal/prop-custody/actWithSide";
import { lastWithSide } from "../../internal/prop-custody/lastWithSide";
import { armLengths } from "../../internal/throwing/armLengths";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * An archer drawing an arrow from the quiver, nocking it, drawing the bow and
 * loosing.
 *
 * Each act plays over the entered posture and leaves the legs to it, so an
 * archer shoots standing, riding a horse or standing on a chariot, forward, to
 * the side or to the rear (the Parthian shot).
 */
export namespace AutoMovieMotionHumanArchery {
  /** An arrow taken from a quiver into the drawing hand. */
  export interface IQuiverDraw {
    /** The arrow. */
    arrow: string;

    /**
     * The quiver, whose `socket` the arrow leaves along. The hand carries the
     * arrow to the side when absent.
     */
    quiver?: string;

    /** The bow the other hand keeps; that arm stays free when absent. */
    bow?: string;

    /** The drawing hand; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /** The arrow's site the hand takes; `nockGrip` when absent. */
    site?: string;

    /**
     * How far the arrow is lifted clear, metres, at least 0; the default lift
     * height (0.1) when absent.
     *
     * @minimum 0
     */
    lift?: number;
  }

  /** A held arrow laid on the string of a held bow. */
  export interface INock {
    /** The held bow. */
    bow: string;

    /** The held arrow. */
    arrow: string;

    /** The hand that holds the arrow; whichever hand holds it when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * Seconds until the arrow meets the string; as long as an aimed movement
     * over that distance takes when absent.
     *
     * @exclusiveMinimum 0
     */
    duration?: number;

    /**
     * Seconds the arrow is held on the string before the hand opens, at least
     * 0; the time a grip takes to load (0.15, Johansson and Westling 1984) when
     * absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** A held bow raised to the line of aim and drawn. */
  export interface IDrawBow {
    /** The held bow. */
    bow: string;

    /** The drawing hand; the one not holding the bow when absent. The other one holds the bow. */
    hand?: AutoMovieHumanSide;

    /** What is aimed at; a point 10 m ahead on the heading when absent. */
    target?: IAutoMovieMotionTarget;

    /**
     * Seconds of the draw; 1 when absent (Soylu et al. 2006).
     *
     * @exclusiveMinimum 0
     */
    draw?: number;

    /**
     * Seconds held at full draw, at least 0; 0.5 when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * How far the string is drawn, metres, at most the bow's own travel; to the
     * anchor at the face when absent.
     *
     * @minimum 0
     */
    drawTravel?: number;
  }

  /** A drawn bow loosed. */
  export interface ILoose {
    /** The held bow. */
    bow: string;

    /** The nocked arrow. */
    arrow: string;

    /**
     * The arrow's speed relative to the bow, metres per second. A riding or
     * driving archer adds the mount's. Published speeds to choose from:
     *
     * - Turkish horn war bow, 72.1 lb at 28 in: 40.0 with a 100.3 g arrow, 47.6
     *   with 69.1 g, 56.4 with 47.9 g, 65.0 with 33.8 g. A reproduction on a
     *   shooting machine, the mean of three shots. Karpowicz, Turkish Bow Tests
     *   (2005). https://atarn.org/islamic/akarpowicz/turkish_bow_tests.htm
     * - Turkish horn war bow, 136 lb at 29 7/8 in: 55.0 with a 100.3 g arrow,
     *   64.1 with 69.1 g, 74.7 with 47.5 g, 85.3 with 33.8 g (the same table).
     * - Yew longbow, 120 lb at 32 in: 57.3 with a 100 g arrow. P. Bickerstaffe,
     *   quoted in Karpowicz, Performance of Turkish Bows (2006), note 18.
     *   https://www.atarn.org/islamic/Performance/Performance_of_Turkish_bows.htm
     * - Olympic recurve bow: 54.7 to 62.2 over eight archers at London 2012, the
     *   arrows' masses not stated. KSL International Archery, Arrow speeds
     *   recorded at the 2012 London Olympics.
     *   https://www.kslinternationalarchery.com/Equipment/Arrow%20speed%202012%20Olympics.pdf
     *
     * @exclusiveMinimum 0
     */
    speed: number;

    /** The drawing hand; the one not holding the bow when absent. */
    hand?: AutoMovieHumanSide;

    /** What is aimed at; a point 10 m ahead on the heading when absent. */
    target?: IAutoMovieMotionTarget;

    /**
     * Seconds of aim before the string is let go, at least 0; 0.1 when absent.
     *
     * @minimum 0
     */
    delay?: number;

    /**
     * Seconds the bow stays up afterwards; 0.35 when absent (Ertan et al.
     * 2003).
     *
     * @exclusiveMinimum 0
     */
    followThrough?: number;
  }

  /**
   * Take an arrow out of a quiver between the fingertips.
   *
   * @param context The archer within reach of the arrow.
   * @returns The draw, with `gripClosed`, which is decisive, `liftOff` when the
   *   arrow is lifted, and `drawn` at the end. The head stays free.
   * @mechanics delegated
   */
  export function quiverDraw(
    context: IAutoMovieMotionHumanActionContext<IQuiverDraw>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { arrow, bow, quiver, hand = "right", lift }: IQuiverDraw =
      context.params;
    const site: IAutoMovieMotionFrameTargetSite & {
      entity: string;
      site: string;
    } = {
      type: "site",
      entity: arrow,
      site: context.params.site ?? "nockGrip",
    };
    const clear: IAutoMovieMotionFrameTarget =
      quiver === undefined
        ? { type: "place", name: "carry", side: hand }
        : {
            type: "proportional",
            of: { type: "site", entity: quiver, site: "socket" },
            y:
              lift === undefined
                ? { metres: 1, factor: { type: "default", key: "lift.height" } }
                : { metres: lift },
          };
    const lifted: boolean = lift !== 0;
    return performLayered<"reach" | "gripClosed" | "liftOff" | "start" | "end">(
      context,
      {
        overlay: true,
        decisive: "gripClosed",
        yields:
          bow !== undefined
            ? ["head"]
            : hand === "right"
              ? ["head", "leftArm", "leftHand"]
              : ["head", "rightArm", "rightHand"],
        timing: {
          phases: [
            {
              name: "reach",
              length: {
                type: "aimed",
                reach: AutoMovieMotionHumanReach.travel({
                  limb: `${hand}Arm`,
                  side: hand,
                  target: site,
                }),
                target: { type: "grip", target: site, side: hand },
              },
              event: false,
            },
            {
              name: "gripClosed",
              length: { type: "default", key: "grip.load" },
              still: true,
              event: false,
            },
            ...(lifted
              ? [
                  {
                    name: "liftOff" as const,
                    length: {
                      type: "aimed" as const,
                      reach: { type: "frames" as const, from: site, to: clear },
                      target: 0,
                    },
                  },
                ]
              : []),
          ],
          names: { end: "drawn" },
        },
        limbs: [
          AutoMovieMotionHumanGrip.on({
            target: site,
            side: hand,
            grip: "precision",
            time: "gripClosed",
            take: true,
            stages: lifted
              ? [
                  {
                    type: "goal",
                    goal: {
                      effector: { type: "held", prop: arrow, site: site.site },
                      target: clear,
                      align: "frame",
                    },
                    start: "end",
                  },
                ]
              : [],
            carrierRecourse: ["turn"],
          }),
        ],
        effects: bow === undefined ? [] : [keep(bow, hand)],
      },
    );
  }

  /**
   * Lay a held arrow's nock on the string of a held bow before the chest and
   * let it go there.
   *
   * @param context The archer with the bow in one hand and the arrow in the
   *   other.
   * @returns The nocking, `nocked` decisive. The string carries the arrow from
   *   `release`. The head stays free.
   * @mechanics delegated
   */
  export function nock(
    context: IAutoMovieMotionHumanActionContext<INock>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { bow, arrow, duration, hold }: INock = context.params;
    const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
      context.params.hand ?? { type: "holder", prop: arrow };
    function place(side: AutoMovieHumanSide): IAutoMovieMotionFrameTargetProportional {
      return {
        type: "proportional",
        of: { type: "link", link: "chest" },
        x: armLengths(side === "right" ? 0.08 : -0.08),
        y: armLengths(0.04),
        z: armLengths(0.34),
      };
    }
    const shaft: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: arrow,
      site: "nock",
      axis: { from: "nock", to: "tip" },
    };
    return performLayered<"approach" | "nocked" | "release" | "start" | "end">(
      context,
      {
        overlay: true,
        decisive: "nocked",
        yields: ["head"],
        timing: {
          phases: [
            {
              name: "approach",
              length: duration ?? lastWithSide(hand, (side) => ({
                type: "aimed",
                reach: AutoMovieMotionHumanReach.travel({
                  limb: `${side}Arm`,
                  side,
                  effector: shaft,
                  target: place(side),
                }),
                target: 0,
              })),
              event: false,
            },
            {
              name: "nocked",
              length: hold ?? { type: "default", key: "grip.load" },
              fixed: true,
            },
            {
              name: "release",
              length: { type: "default", key: "grip.open" },
              fixed: true,
            },
          ],
        },
        limbs: [
          actWithSide(hand, (side) => AutoMovieMotionHumanReach.arm({
            side: opposite(side),
            stages: [
              {
                type: "goal",
                goal: {
                  effector: { type: "held", prop: bow, site: "nock" },
                  target: {
                    ...place(side),
                    facing: {
                      z: { x: -1, y: 0, z: 0 },
                      y: { x: 0, y: 0, z: -1 },
                    },
                  },
                  align: "frame",
                  track: "live",
                },
                start: "nocked",
                end: "end",
              },
            ],
            carrierRecourse: [],
          })),
          actWithSide(hand, (side) => AutoMovieMotionHumanReach.arm({
            side,
            stages: [
              {
                type: "goal",
                goal: {
                  effector: shaft,
                  target: place(side),
                  align: "frame",
                  track: "live",
                },
                start: "nocked",
                end: "release",
              },
            ],
            carrierRecourse: [],
          })),
        ],
        effects: [
          actWithSide(hand, (side) => keep(bow, side)),
          actWithSide(hand, (side) => AutoMovieMotionHumanCustody.prepareCarry({
            prop: arrow,
            sides: [side],
            start: "start",
            end: "release",
          })),
          AutoMovieMotionHumanCustody.transfer({
            prop: arrow,
            to: { type: "mount", entity: bow, site: "nock" },
            time: "release",
          }),
          actWithSide(hand, (side) => AutoMovieMotionHumanHand.shape<"release" | "end">({
            side,
            shape: "relaxed",
            start: "release",
            end: "end",
          })),
        ],
      },
    );
  }

  /**
   * Raise a held bow to the line of aim, side-on to the target, and draw its
   * string to the face. A nocked arrow rides the string.
   *
   * @param context The archer with the bow in hand.
   * @returns The draw, with `draw` and `drawn`, which is decisive.
   * @mechanics delegated
   */
  export function drawBow(
    context: IAutoMovieMotionHumanActionContext<IDrawBow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { bow, target }: IDrawBow = context.params;
    const { draw = 1, hold = 0.5, drawTravel }: IDrawBow = context.params;
    const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
      context.params.hand ?? { type: "holder", prop: bow, other: true };
    return performLayered<"raise" | "draw" | "drawn" | "start" | "end">(
      context,
      {
        overlay: true,
        decisive: "drawn",
        timing: {
          phases: [
            { name: "raise", length: 0.45, event: false },
            { name: "draw", length: draw },
            { name: "drawn", length: hold, fixed: true },
          ],
        },
        body: [
          actWithSide(hand, (side) => sideOn(side, target, "draw")),
          actWithSide(hand, (side) => sight(side, target, "draw")),
        ],
        limbs: [actWithSide(hand, (side) => aimBow(bow, side, target, "draw"))],
        effects: [
          actWithSide(hand, (side) => keep(bow, side)),
          actWithSide(hand, (side) => AutoMovieMotionHumanGrip.drive({
            target: { type: "site", entity: bow, site: "string" },
            effector: { type: "hand", side, surface: "grip" },
            mechanism: {
              type: "slide",
              travel: drawTravel ?? {
                to: {
                  type: "proportional",
                  of: sightLine(`${side}Eye`, target),
                  x: armLengths(side === "right" ? 0.14 : -0.14),
                  y: armLengths(0.08),
                  z: armLengths(-0.14),
                },
              },
            },
            start: "start",
            time: "draw",
            holdEnd: "drawn",
            release: "end",
          })),
          actWithSide(hand, (side) => AutoMovieMotionHumanHand.shape<"draw" | "end">({
            side,
            shape: "relaxed",
            curl: 55,
            start: "draw",
            end: "end",
          })),
        ],
      },
    );
  }

  /**
   * Let go of a drawn string. The arrow leaves along its own line, the string
   * snaps back to rest and the bow stays up.
   *
   * @param context The archer at full draw with the arrow on the string.
   * @returns The shot, with `release`, which is decisive, and `followThrough`.
   * @mechanics delegated
   */
  export function loose(
    context: IAutoMovieMotionHumanActionContext<ILoose>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { bow, arrow, speed, target }: ILoose = context.params;
    const hand: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule =
      context.params.hand ?? { type: "holder", prop: bow, other: true };
    return performLayered<
      "aim" | "release" | "followThrough" | "start" | "end"
    >(context, {
      overlay: true,
      decisive: "release",
      timing: {
        phases: [
          {
            name: "aim",
            length: context.params.delay ?? 0.1,
            event: false,
            fixed: true,
          },
          { name: "release", length: 0.04, fixed: true },
          {
            name: "followThrough",
            length: context.params.followThrough ?? 0.35,
            fixed: true,
          },
        ],
      },
      body: [
        actWithSide(hand, (side) => sideOn(side, target, "release")),
        actWithSide(hand, (side) => sight(side, target, "release")),
      ],
      limbs: [
        actWithSide(hand, (side) => aimBow(bow, side, target, "release")),
        actWithSide(hand, (side) => AutoMovieMotionHumanReach.arm({
          side,
          start: "release",
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side },
                target: {
                  type: "proportional",
                  of: sightLine(`${side}Eye`, target),
                  x: armLengths(side === "right" ? 0.16 : -0.16),
                  y: { ...armLengths(0.08), metres: -0.08 },
                  z: armLengths(-0.14),
                },
                align: "frame",
                track: "live",
              },
              start: "end",
            },
          ],
          carrierRecourse: [],
        })),
      ],
      effects: [
        actWithSide(hand, (side) => keep(bow, side)),
        actWithSide(hand, (side) => AutoMovieMotionHumanCustody.loose({
          prop: arrow,
          side,
          time: "release",
          line: { type: "own", from: "nock", to: "tip" },
          speed,
        })),
        {
          type: "drive",
          props: {
            prop: bow,
            articulation: "string",
            keys: [
              { time: "release", travel: 0, stop: true },
              { time: "followThrough", travel: "rest", stop: true },
            ],
          },
        },
        actWithSide(hand, (side) => AutoMovieMotionHumanHand.shape<"release" | "end">({
          side,
          shape: "flat",
          start: "release",
          end: "end",
        })),
      ],
    });
  }

  /** The bow hand keeps the bow through the act. */
  function keep(
    bow: string,
    hand: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartCustodyCarry<"start" | "end"> {
    return AutoMovieMotionHumanCustody.prepareCarry({
      prop: bow,
      sides: [opposite(hand)],
      start: "start",
      end: "end",
    });
  }

  /** Turn the chest side-on, the bow shoulder toward the target. */
  function sideOn<Instant extends string>(
    hand: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget | undefined,
    by: Instant,
  ): IAutoMovieMotionHumanPartTrunkTurn<Instant | "start" | "end"> {
    return AutoMovieMotionHumanTrunk.turn<Instant | "start" | "end">({
      start: "start",
      end: "end",
      rise: { start: "start", end: by },
      fall: 0,
      by: {
        type: "target",
        target: {
          type: "proportional",
          of: sightLine(`${hand}Eye`, target),
          x: { metres: hand === "right" ? 10 : -10 },
        },
        most: 35,
        track: "live",
      },
    });
  }

  /** Turn the head and the eyes to the target. */
  function sight<Instant extends string>(
    hand: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget | undefined,
    by: Instant,
  ): IAutoMovieMotionHumanPartLookAt<Instant | "start" | "end"> {
    return AutoMovieMotionHumanLook.at<Instant | "start" | "end">({
      start: "start",
      end: "end",
      rise: { start: "start", end: by },
      fall: 0,
      target: sightTarget(`${hand}Eye`, target),
      recruit: "head",
    });
  }

  /** Hold the bow upright on the line of aim at the bow arm's length. */
  function aimBow<Instant extends string>(
    bow: string,
    hand: AutoMovieHumanSide,
    target: IAutoMovieMotionTarget | undefined,
    by: Instant,
  ): IAutoMovieMotionHumanPartReachArm<Instant | "start" | "end"> {
    return AutoMovieMotionHumanReach.arm<Instant | "start" | "end">({
      side: opposite(hand),
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: bow, site: "grip" },
            target: {
              type: "proportional",
              of: sightLine(`${hand}Eye`, target),
              x: armLengths(hand === "right" ? -0.08 : 0.08),
              y: armLengths(0.72),
              z: armLengths(-0.14),
              facing: { z: { x: 1, y: 0, z: 0 }, y: { x: 0, y: -1, z: 0 } },
            },
            align: "frame",
            track: "live",
          },
          start: by,
          end: "end",
        },
      ],
      carrierRecourse: [],
    });
  }

  /** The other side. */
  function opposite(side: AutoMovieHumanSide): AutoMovieHumanSide {
    return side === "right" ? "left" : "right";
  }
}
