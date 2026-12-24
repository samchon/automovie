import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetAimed,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPartCustodyCarry,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkTurn,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanSideRule,
} from "@automovie/interface";

import { rangedPlay } from "../../internal/play/rangedPlay";
import { sided } from "../../internal/social-act/sided";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";

const { freeArm } = rangedPlay;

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

    /**
     * The drawing hand; when absent, the one not holding the bow, or the
     * dominant hand without a bow.
     */
    hand?: AutoMovieHumanSide;

    /** The arrow's site the hand takes; `nockGrip` when absent. */
    site?: string;

    /**
     * How far the arrow is lifted clear along the quiver's socket, metres.
     * Without a quiver a lifted arrow goes to `carry`. 0 leaves the arrow where
     * the hand took it.
     *
     * @minimum 0
     */
    lift: number;

    /**
     * Authored carry target frame reached at `drawn` when no quiver is named.
     * Omit for compiler carry place.
     */
    carry?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds from entry until the drawing hand meets the arrow site.
     * Omit for compiler aimed timing.
     *
     * @exclusiveMinimum 0
     */
    reach?: number;

    /**
     * Seconds the closed grip loads on the arrow before the lift. Omit for no
     * wait.
     *
     * @minimum 0
     */
    gripClosed?: number;

    /**
     * Seconds from grip closure until the arrow reaches the cleared target.
     * Omit for compiler aimed timing.
     *
     * @exclusiveMinimum 0
     */
    liftOff?: number;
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
     * Seconds the arrow is held on the string before the hand opens.
     *
     * @minimum 0
     */
    hold: number;

    /**
     * Seconds from release until the drawing hand is relaxed.
     *
     * @minimum 0
     */
    release: number;

    /** Where the two nocks meet; {@link NOCKING} when absent. */
    place?: INockPlace;
  }

  /** A place before the chest, in lengths of the arm to the wrist. */
  export interface INockPlace {
    /** Toward the side of the drawing hand. */
    out: number;
    up: number;
    ahead: number;
  }

  /** Low before the breastbone, where both hands and the string are in view. The shares are authored choices. */
  export const NOCKING = {
    out: 0.08,
    up: 0.04,
    ahead: 0.34,
  } as const satisfies INockPlace;

  /** Where a drawing hand comes to rest beside the face. */
  export interface IAnchor {
    /** The place on the face, on the side of the drawing hand. */
    region: "jaw" | "cheek" | "ear";

    /** Hand lengths out of it and above it; negative below. */
    out: number;
    up: number;
  }

  /**
   * Three anchors. The longer the way to it, the longer the draw. The shares are authored
   * choices.
   */
  export const ANCHORS = {
    /** The index finger under the jaw, the string at the chin. */
    chin: { region: "jaw", out: 0.1, up: -0.2 },

    /** The fingers at the corner of the mouth. */
    mouth: { region: "jaw", out: 0.2, up: 0.15 },

    /** Past the cheek to the ear, as with a war bow. */
    ear: { region: "ear", out: 0.25, up: -0.1 },
  } as const satisfies Record<string, IAnchor>;

  /** How an archer stands behind a drawn bow. */
  export interface IForm {
    /** Where the drawing hand ends; `ANCHORS.mouth` when absent. */
    anchor?: IAnchor;

    /**
     * The distance from the bow shoulder to the bow's grip, a share of that arm's length to
     * the wrist; 1 when absent, which leaves the elbow a little bent.
     *
     * @exclusiveMinimum 0
     * @maximum 1
     */
    stretch?: number;

    /**
     * The most degrees the chest turns side-on over the entered legs, 35 when absent. An
     * archer whose legs already stand side-on needs less.
     *
     * @minimum 0
     */
    turn?: number;
  }

  /** A held bow raised to the line of aim and drawn. */
  export interface IDrawBow extends IForm {
    /** The held bow. */
    bow: string;

    /** The drawing hand; the one not holding the bow when absent. The other one holds the bow. */
    hand?: AutoMovieHumanSide;

    /** Frame at the drawing eye, +Y toward the mark and +Z up. */
    line: IAutoMovieMotionFrameTargetAimed;
    /** Seconds to raise, draw and hold the bow. */
    raise: number;
    draw: number;
    hold: number;

    /** Metres of string travel. Omit to draw to the anchor, which leaves the length to the body. */
    drawTravel?: number;

    /** Degrees the fingers hook round the string, 55 when absent. */
    curl?: number;
  }

  /** A drawn bow loosed. The form is the one it was drawn with. */
  export interface ILoose extends IForm {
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

    line: IAutoMovieMotionFrameTargetAimed;
    /** Seconds to release, to return the string and to follow through. */
    delay: number;
    release: number;
    followThrough: number;

    /** Hand lengths the open hand goes back past the anchor, 0.5 when absent. */
    follow?: number;
  }

  export function quiverDraw(p: IQuiverDraw): IAutoMovieMotionHumanPlay {
    const { arrow, bow, quiver, lift }: IQuiverDraw = p;
    const site: IAutoMovieMotionFrameTargetSite & {
      entity: string;
      site: string;
    } = {
      type: "site",
      entity: arrow,
      site: p.site ?? "nockGrip",
    };
    const lifted: boolean = lift !== 0;
    return rangedPlay("quiverDraw",
      p.hand ?? (bow === undefined ? DOMINANT : drawing(bow)),
      (hand: AutoMovieHumanSide) => {
        const clear: IAutoMovieMotionFrameTarget =
          quiver === undefined
            ? (p.carry ?? { type: "place", name: "carry", side: hand })
            : {
                type: "proportional",
                of: { type: "site", entity: quiver, site: "socket" },
                y: { metres: lift },
              };
        return {
          decisive: "gripClosed",
          yields: bow !== undefined ? ["head"] : freeArm(hand),
          timing: {
            phases: [
              {
                name: "reach",
                length: p.reach ?? {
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
                length: p.gripClosed ?? 0,
                still: true,
              },
              ...(lifted
                ? [
                    {
                      name: "liftOff" as const,
                      length: p.liftOff ?? {
                        type: "aimed" as const,
                        reach: {
                          type: "frames" as const,
                          from: { type: "root" as const, entity: arrow },
                          to: clear,
                        },
                        target: 0,
                      },
                    },
                  ]
                : []),
            ],
            names: { end: "drawn" },
          },
          groups: { action: [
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
                        effector: { type: "held", prop: arrow },
                        target: clear,
                        align: "frame",
                      },
                      start: "end",
                    },
                  ]
                : [],
              carrierRecourse: ["turn"],
            }),
            ...(bow === undefined ? [] : [keep(bow, hand)]),
          ] },
        };
      },
      { overlay: true },
    );
  }

  export function nock(p: INock): IAutoMovieMotionHumanPlay {
    const { bow, arrow, duration, hold, release, place: at = NOCKING }: INock = p;
    const shaft: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: arrow,
      site: "nock",
      axis: { from: "nock", to: "tip" },
    };
    return rangedPlay("nock",
      p.hand ?? { type: "holder", prop: arrow },
      (hand: AutoMovieHumanSide) => {
        const place: IAutoMovieMotionFrameTargetProportional = {
          type: "proportional",
          of: { type: "link", link: "chest" },
          // +X is the left of the chest.
          x: armLengths(hand === "right" ? -at.out : at.out),
          y: armLengths(at.up),
          z: armLengths(at.ahead),
        };
        return {
          decisive: "nocked",
          yields: ["head"],
          timing: {
            phases: [
              {
                name: "approach",
                length: duration ?? {
                  type: "aimed",
                  reach: AutoMovieMotionHumanReach.travel({
                    limb: `${hand}Arm`,
                    side: hand,
                    effector: shaft,
                    target: place,
                  }),
                  target: 0,
                },
                event: false,
              },
              {
                name: "nocked",
                length: hold,
                fixed: true,
              },
              {
                name: "release",
                length: release,
                fixed: true,
              },
            ],
          },
          groups: { action: [
            AutoMovieMotionHumanReach.arm({
              side: AutoMovieMotionHumanSide.other(hand),
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: { type: "held", prop: bow, site: "nock" },
                    target: {
                      ...place,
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
            }),
            AutoMovieMotionHumanReach.arm({
              side: hand,
              stages: [
                {
                  type: "goal",
                  goal: { effector: shaft, target: place, align: "frame", track: "live" },
                  start: "nocked",
                  end: "release",
                },
              ],
              carrierRecourse: [],
            }),
            keep(bow, hand),
            AutoMovieMotionHumanCustody.prepareCarry({
              prop: arrow,
              sides: [hand],
              start: "start",
              end: "release",
            }),
            AutoMovieMotionHumanCustody.transfer({
              prop: arrow,
              to: { type: "mount", entity: bow, site: "nock" },
              time: "release",
            }),
            AutoMovieMotionHumanHand.shape<"release" | "end">({
              side: hand,
              shape: "relaxed",
              start: "release",
              end: "end",
            }),
          ] },
        };
      },
      { overlay: true },
    );
  }

  export function drawBow(p: IDrawBow): IAutoMovieMotionHumanPlay {
    const { bow, line, draw, hold, drawTravel, curl = 55 } = p;
    return rangedPlay(
      "drawBow",
      p.hand ?? drawing(bow),
      (hand: AutoMovieHumanSide) => ({
        decisive: "drawn",
        timing: {
          phases: [
            { name: "raise", length: p.raise, event: false },
            { name: "draw", length: draw },
            { name: "drawn", length: hold, fixed: true },
          ],
        },
        groups: {
          action: [
            sideOn(hand, p, "draw"),
            sight(line, "draw"),
            aimBow(bow, hand, p, "draw"),
            keep(bow, hand),
            AutoMovieMotionHumanGrip.drive({
              target: { type: "site", entity: bow, site: "string" },
              effector: { type: "hand", side: hand, surface: "grip" },
              mechanism: {
                type: "slide",
                travel: drawTravel ?? { to: shot(hand, p) },
              },
              start: "start",
              time: "draw",
              holdEnd: "drawn",
              release: "end",
            }),
            AutoMovieMotionHumanHand.shape<"draw" | "end">({
              side: hand,
              shape: "relaxed",
              curl,
              start: "draw",
              end: "end",
            }),
          ],
        },
      }),
      { overlay: true },
    );
  }

  export function loose(p: ILoose): IAutoMovieMotionHumanPlay {
    const { bow, arrow, speed, line, follow = 0.5 } = p;
    return rangedPlay(
      "loose",
      p.hand ?? drawing(bow),
      (hand) => ({
        decisive: "release",
        timing: {
          phases: [
            {
              name: "aim",
              length: p.delay,
              event: false,
              fixed: true,
            },
            { name: "release", length: p.release, fixed: true },
            {
              name: "followThrough",
              length: p.followThrough,
              fixed: true,
            },
          ],
        },
        groups: {
          action: [
            sideOn(hand, p, "release"),
            sight(line, "release"),
            aimBow(bow, hand, p, "release"),
            AutoMovieMotionHumanReach.arm({
              side: hand,
              start: "release",
              stages: [
                {
                  type: "goal",
                  goal: {
                    effector: { type: "hand", side: hand },
                    target: {
                      type: "proportional",
                      of: shot(hand, p),
                      y: { shares: { hand: -follow } },
                    },
                    align: "frame",
                    track: "live",
                  },
                  start: "end",
                },
              ],
              carrierRecourse: [],
            }),
            keep(bow, hand),
            AutoMovieMotionHumanCustody.loose({
              prop: arrow,
              side: hand,
              time: "release",
              line: { type: "own", from: "nock", to: "tip" },
              speed,
            }),
            AutoMovieMotionHumanMechanism.drive({
              prop: bow,
              articulation: "string",
              keys: [
                { time: "release", travel: 0, stop: true },
                { time: "followThrough", travel: "rest", stop: true },
              ],
            }),
            AutoMovieMotionHumanHand.shape<"release" | "end">({
              side: hand,
              shape: "flat",
              start: "release",
              end: "end",
            }),
          ],
        },
      }),
      { overlay: true },
    );
  }

  /** The bow hand keeps the bow through the act. */
  function keep(
    bow: string,
    hand: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPartCustodyCarry<"start" | "end"> {
    return AutoMovieMotionHumanCustody.prepareCarry({
      prop: bow,
      sides: [AutoMovieMotionHumanSide.other(hand)],
      start: "start",
      end: "end",
    });
  }

  /** Turn the chest side-on, the bow shoulder toward the target. */
  function sideOn<Instant extends string>(
    hand: AutoMovieHumanSide,
    { line, turn = 35 }: IShot,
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
          // Far out to the drawing side, so that it gives a direction and no place.
          type: "proportional",
          of: line,
          x: { metres: hand === "right" ? 10 : -10 },
        },
        most: turn,
        track: "live",
      },
    });
  }

  /** Turn the head and the eyes to the target. */
  function sight<Instant extends string>(
    target: IAutoMovieMotionFrameTargetAimed,
    by: Instant,
  ): IAutoMovieMotionHumanPartLookAt<Instant | "start" | "end"> {
    return AutoMovieMotionHumanLook.at<Instant | "start" | "end">({
      start: "start",
      end: "end",
      rise: { start: "start", end: by },
      fall: 0,
      target: target.toward,
      recruit: "head",
    });
  }

  /** What places a drawn bow. */
  type IShot = IForm & Pick<IDrawBow, "line">;

  /** The line of the arrow at full draw: from the anchor, +Y toward the mark and +Z up. */
  function shot(
    hand: AutoMovieHumanSide,
    { line, anchor = ANCHORS.mouth }: IShot,
  ): IAutoMovieMotionFrameTargetAimed {
    const site: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      site: sided(anchor.region, hand),
    };
    return {
      type: "aimed",
      at: {
        type: "proportional",
        of: line,
        // +X is the right of a line that looks ahead with +Z up.
        x: { from: site, shares: { hand: hand === "right" ? anchor.out : -anchor.out } },
        y: { from: site },
        z: { from: site, shares: { hand: anchor.up } },
      },
      toward: line.toward,
      roll: line.roll,
    };
  }

  /** Hold the bow upright on the line of the arrow, as far ahead as the bow arm reaches. */
  function aimBow<Instant extends string>(
    bow: string,
    hand: AutoMovieHumanSide,
    form: IShot,
    by: Instant,
  ): IAutoMovieMotionHumanPartReachArm<Instant | "start" | "end"> {
    const side: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return AutoMovieMotionHumanReach.arm<Instant | "start" | "end">({
      side,
      stages: [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: bow, site: "grip" },
            target: {
              type: "proportional",
              of: {
                type: "extended",
                // The arrow's line along +Z, its left +X.
                of: { type: "proportional", of: shot(hand, form), facing: { z: { x: 0, y: 1, z: 0 }, y: { x: 0, y: 0, z: 1 } } },
                limb: "arm",
                side,
                share: form.stretch ?? 1,
              },
              // The string looks back at the archer.
              facing: { z: { x: -1, y: 0, z: 0 }, y: { x: 0, y: 0, z: -1 } },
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

  function armLengths(
    share: number,
  ): IAutoMovieMotionFrameTargetProportional.ILength {
    return { shares: { upperArm: share, forearm: share } };
  }

  function drawing(bow: string): IAutoMovieMotionHumanSideRule {
    return { type: "holder", prop: bow, other: true };
  }

  /** The dominant hand. */
  const DOMINANT: IAutoMovieMotionHumanSideRule = {
    type: "dominant",
    limb: "hand",
  };
}
