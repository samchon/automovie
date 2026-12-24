import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { rangedPlay } from "../../internal/play/rangedPlay";
import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanMechanism } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanMechanism";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

const { freeArm, pull, sight } = rangedPlay;

/** Span, load and shoot a crossbow. Phase lengths are seconds. */
export namespace AutoMovieMotionHumanCrossbow {
  export interface ISpanStirrup extends ISpan {
    foot?: AutoMovieHumanSide;
    /** String travel in metres. */
    travel: number;
    /** Forward lean in degrees. */
    lean: number;
    /**
     * Degrees both knees bend to come down to the string; they stay as entered when absent.
     *
     * @minimum 0
     */
    knees?: number;
    /** Whether the other hand draws the string beside the first; the first alone when absent. */
    both?: boolean;
    draw: number;
  }

  export interface ISpanCranequin extends ISpan {
    /**
     * Crank travel in degrees. The string comes back by the crossbow's own share of it, so
     * the bow is spanned when the crank has made all its turns.
     */
    angle: number;
    wind: number;
    steady?: boolean;
  }

  export interface ILoadBolt {
    crossbow: string;
    bolt: string;
    hand: AutoMovieHumanSide;
    /**
     * Seconds to carry the bolt to the nock. Omit for compiler aimed timing.
     *
     * @exclusiveMinimum 0
     */
    carry?: number;
    /**
     * Seconds from seating the bolt to open fingers.
     *
     * @minimum 0
     */
    releaseSeconds: number;
    /**
     * Seconds to withdraw the hand after releasing the bolt. Omit for compiler aimed timing.
     *
     * @exclusiveMinimum 0
     */
    release?: number;
    /**
     * Straight last stretch of the bolt into the nock, metres.
     *
     * @minimum 0
     */
    setback: number;
    /**
     * Straight first stretch of the hand back out after releasing, metres.
     *
     * @minimum 0
     */
    retreat: number;
  }

  export interface IAim {
    crossbow: string;
    hand?: AutoMovieHumanSide;
    /**
     * Where the crossbow is held, +Y from the butt to the rail and +Z up from it. A place
     * on the shoulder, such as by `AutoMovieMotionHumanRifle.shouldered`, is one of the
     * butt.
     */
    goal: IAutoMovieMotionFrameTarget;
    /** What of the crossbow the goal is for; its grip when absent. */
    at?: "butt" | "grip";
    /** The site under the stock that the other hand carries, such as `foreEnd`; it stays free when absent. */
    support?: string;
    raise: number;
    hold: number;
  }

  export type IShoot = Omit<IAim, "raise" | "hold"> & {
    press: number;
    rise: number;
    recover: number;
    /**
     * Where the kick carries the crossbow, stated as `goal` is.
     *
     * @todo Waits for an impulse on a held prop that the hands, the shoulder and the trunk
     *   give way to. Then the impulse of the string replaces this place and `rise`.
     */
    recoil: IAutoMovieMotionFrameTarget;
    /** The trigger the index finger pulls; `trigger` when absent, and `null` pulls none. */
    trigger?: string | null;
    /**
     * The part that flies home with the string as the bow shoots; `string` when absent.
     * `null` moves none, as on a crossbow whose string follows its crank.
     */
    string?: string | null;
  } & ({ bolt: string; speed: number } | { bolt?: never; speed?: never });

  /** Keep the stirrup planted throughout the pull. */
  export function spanStirrup(p: ISpanStirrup): IAutoMovieMotionHumanPlay {
    return rangedPlay("spanStirrup", p.hand ?? { type: "dominant", limb: "hand" }, (
      hand,
    ) => ({
      decisive: "spanned", yields: p.both ? ["head"] : freeArm(hand),
      timing: { phases: [
        { name: "approach", length: p.approach, event: false },
        { name: "draw", length: p.draw },
        { name: "spanned", length: p.release },
      ] },
      groups: { action: [
        AutoMovieMotionHumanFoot.plant({
          side: p.foot ?? AutoMovieMotionHumanSide.other(hand),
          target: { type: "site", entity: p.crossbow, site: "stirrup" },
          start: "draw", end: "spanned",
        }),
        AutoMovieMotionHumanTrunk.lean({
          start: "start", end: "end", toward: { type: "heading", azimuth: 0 }, angle: p.lean,
        }),
        ...(p.knees === undefined ? [] : [AutoMovieMotionHumanTrunk.crouch({
          start: "start", end: "end", rise: { start: "start", end: "draw" }, fall: { start: "spanned", end: "end" },
          depth: { type: "knee", degrees: p.knees }, pitch: 0,
        })]),
        // The other hand takes the string a hand's breadth beside the first, across the stock.
        // @todo Waits for a place on a line between two parts of a prop that follows the line
        //   as it bends. Then that place replaces the one straight beside the nocking point.
        ...(p.both ? [AutoMovieMotionHumanReach.arm<string>({
          side: AutoMovieMotionHumanSide.other(hand), shape: "fist", back: "end",
          stages: [{
            type: "goal", start: "draw", end: "spanned",
            goal: {
              effector: { type: "hand", side: AutoMovieMotionHumanSide.other(hand), surface: "grip" },
              target: {
                type: "proportional", of: { type: "site", entity: p.crossbow, site: "string" }, axes: "of",
                z: { shares: { handBreadth: hand === "right" ? 1 : -1 } },
              },
              align: "contact", track: "live",
            },
          }],
        })] : []),
        AutoMovieMotionHumanGrip.drive({
          target: { type: "site", entity: p.crossbow, site: "string" },
          effector: { type: "hand", side: hand, surface: "grip" },
          mechanism: { type: "slide", travel: p.travel },
          start: "start", time: "draw", holdEnd: "spanned", end: "end",
        }),
      ] },
    }));
  }

  /** Keep an entered support grip or request a brace at the fore end. */
  export function spanCranequin(p: ISpanCranequin): IAutoMovieMotionHumanPlay {
    return rangedPlay(
      "spanCranequin",
      p.hand ?? { type: "dominant", limb: "hand" },
      (hand) => ({
        decisive: "spanned",
        yields: ["head"],
        timing: {
          phases: [
            { name: "approach", length: p.approach, event: false },
            { name: "wind", length: p.wind },
            { name: "spanned", length: p.release },
          ],
        },
        groups: {
          action: [
            steady(p, AutoMovieMotionHumanSide.other(hand)),
            AutoMovieMotionHumanGrip.drive({
              target: { type: "site", entity: p.crossbow, site: "crank" },
              effector: { type: "hand", side: hand, surface: "grip" },
              mechanism: { type: "turn", angle: p.angle },
              start: "start",
              time: "wind",
              holdEnd: "spanned",
              end: "end",
            }),
          ],
        },
      }),
    );
  }

  export function loadBolt(p: ILoadBolt): IAutoMovieMotionHumanPlay {
    return {
      ...AutoMovieMotionHumanHandling.putDown({
        type: "socket", prop: p.bolt, hand: p.hand,
        onto: { prop: p.crossbow, point: "nock", via: "nock" },
        ...(p.carry === undefined ? {} : { carry: p.carry }),
        releaseSeconds: p.releaseSeconds,
        ...(p.release === undefined ? {} : { release: p.release }),
        setback: p.setback, retreat: p.retreat,
      }),
      name: "loadBolt",
    };
  }

  /** Bring a held crossbow to its place and keep it there. */
  export function aim(p: IAim): IAutoMovieMotionHumanPlay {
    return rangedPlay(
      "aim",
      p.hand ?? { type: "holder", prop: p.crossbow },
      (hand) => ({
        decisive: "aimed",
        yields: p.support === undefined ? freeArm(hand) : ["head"],
        timing: {
          phases: [
            { name: "raise", length: p.raise, event: false },
            { name: "aimed", length: p.hold, fixed: true },
          ],
        },
        groups: {
          action: [
            AutoMovieMotionHumanReach.arm({
              side: hand,
              stages: [sight(stock(p), p.goal, "aimed", "end")],
            }),
            AutoMovieMotionHumanCustody.prepareCarry({
              prop: p.crossbow,
              sides: [hand],
              start: "start",
              end: "end",
            }),
            ...supported(p, hand, "aimed"),
          ],
        },
      }),
    );
  }

  /**
   * Shoot once. The index finger pulls the trigger, which frees the string at `break`, and
   * the string is home at `risen`.
   *
   * @todo Waits for a joint that holds another one until it moves. Then pulling the trigger
   *   frees the string by itself and no drive of the string is declared here.
   */
  export function shoot(p: IShoot): IAutoMovieMotionHumanPlay {
    const bow: IAutoMovieMotionHumanEffectorHeld = stock(p);
    const string: string | null = p.string === undefined ? "string" : p.string;
    return rangedPlay("shoot", p.hand ?? { type: "holder", prop: p.crossbow }, (
      hand,
    ) => ({
      decisive: "break", yields: p.support === undefined ? freeArm(hand) : ["head"],
      timing: { phases: [
        { name: "press", length: p.press, event: false },
        { name: "break", length: p.rise },
        { name: "risen", length: p.recover },
      ] },
      groups: { action: [
        AutoMovieMotionHumanReach.arm({ side: hand, stages: [
          sight(bow, p.goal, "break"), sight(bow, p.recoil, "risen"), sight(bow, p.goal, "end"),
        ] }),
        AutoMovieMotionHumanCustody.prepareCarry({ prop: p.crossbow, sides: [hand], start: "start", end: "end" }),
        ...supported(p, hand, "break"),
        ...pull(p.crossbow, hand, p.trigger === undefined ? "trigger" : p.trigger, "break", "risen", "end"),
        ...(string === null ? [] : [AutoMovieMotionHumanMechanism.drive<string>({
          prop: p.crossbow, articulation: string,
          keys: [{ time: "break", travel: 0, stop: true }, { time: "risen", travel: "rest", stop: true }],
        })]),
        ...(p.bolt === undefined ? [] : [AutoMovieMotionHumanCustody.loose({
          prop: p.bolt, time: "break", line: { type: "own", from: "nock", to: "tip" }, speed: p.speed,
        })]),
      ] },
    }));
  }

  interface ISpan {
    crossbow: string;
    hand?: AutoMovieHumanSide;
    approach: number;
    release: number;
  }

  function steady(
    p: ISpanCranequin,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand {
    return AutoMovieMotionHumanCustody.holdsProp({
      side, prop: p.crossbow,
      operation: AutoMovieMotionHumanCustody.prepareCarry({
        prop: p.crossbow, sides: [side], start: "start", end: "end",
      }),
      ...(p.steady ? { otherwise: AutoMovieMotionHumanGrip.on({
        side, target: { type: "site", entity: p.crossbow, site: "foreEnd" },
        start: "start", time: "wind", release: "spanned", back: "end", take: false,
      }) } : {}),
    });
  }

  function stock(
    { crossbow, at = "grip" }: Pick<IAim, "crossbow" | "at">,
  ): IAutoMovieMotionHumanEffectorHeld {
    return {
      type: "held",
      prop: crossbow,
      site: at,
      axis: { from: "butt", to: "rail" },
    };
  }

  /** The other hand keeps the crossbow it already carries, or takes it under the stock. */
  function supported(
    { crossbow, support }: Pick<IAim, "crossbow" | "support">, hand: AutoMovieHumanSide, time: string,
  ): readonly IAutoMovieMotionHumanOperand<string>[] {
    if (support === undefined) return [];
    const side: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return [
      AutoMovieMotionHumanCustody.holdsProp<string>({
        side,
        prop: crossbow,
        operation: AutoMovieMotionHumanCustody.prepareCarry<string>({
          prop: crossbow,
          sides: [side],
          start: "start",
          end: "end",
        }),
        otherwise: AutoMovieMotionHumanGrip.on<string>({
          side,
          target: { type: "site", entity: crossbow, site: support },
          time,
          take: false,
        }),
      }),
    ];
  }
}
