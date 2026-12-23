import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPlay,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { rangedPlay } from "../../internal/play/rangedPlay";
import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { AutoMovieMotionHumanHandling } from "../interaction/handling/AutoMovieMotionHumanHandling";

const { freeArm, sight } = rangedPlay;

/** Span, load and shoot a crossbow. Phase lengths are seconds. */
export namespace AutoMovieMotionHumanCrossbow {
  interface ISpan {
    crossbow: string;
    hand?: AutoMovieHumanSide;
    approach: number;
    release: number;
  }

  export interface ISpanStirrup extends ISpan {
    foot?: AutoMovieHumanSide;
    /** String travel in metres. */
    travel: number;
    /** Forward lean in degrees. */
    lean: number;
    draw: number;
  }

  export interface ISpanCranequin extends ISpan {
    /** Crank travel in degrees. */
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
    /** Ready or aimed grip frame, +Y from butt to rail. */
    goal: IAutoMovieMotionFrameTarget;
    raise: number;
    hold: number;
  }

  export type IShoot = Omit<IAim, "raise" | "hold"> & {
    press: number;
    rise: number;
    recover: number;
    recoil: IAutoMovieMotionFrameTarget;
  } & ({ bolt: string; speed: number } | { bolt?: never; speed?: never });

  /** Keep the stirrup planted throughout the pull. */
  export function spanStirrup(p: ISpanStirrup): IAutoMovieMotionHumanPlay {
    return rangedPlay("spanStirrup", p.hand ?? { type: "dominant", limb: "hand" }, (hand) => ({
      decisive: "spanned", yields: freeArm(hand),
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
    return rangedPlay("spanCranequin", p.hand ?? { type: "dominant", limb: "hand" }, (hand) => ({
      decisive: "spanned", yields: ["head"],
      timing: { phases: [
        { name: "approach", length: p.approach, event: false },
        { name: "wind", length: p.wind },
        { name: "spanned", length: p.release },
      ] },
      groups: { action: [
        steady(p, AutoMovieMotionHumanSide.other(hand)),
        AutoMovieMotionHumanGrip.drive({
          target: { type: "site", entity: p.crossbow, site: "crank" },
          effector: { type: "hand", side: hand, surface: "grip" },
          mechanism: { type: "turn", angle: p.angle },
          start: "start", time: "wind", holdEnd: "spanned", end: "end",
        }),
      ] },
    }));
  }

  function steady(p: ISpanCranequin, side: AutoMovieHumanSide): IAutoMovieMotionHumanOperand {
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

  export function aim(p: IAim): IAutoMovieMotionHumanPlay {
    return rangedPlay("aim", p.hand ?? { type: "holder", prop: p.crossbow }, (hand) => ({
      decisive: "aimed", yields: freeArm(hand),
      timing: { phases: [
        { name: "raise", length: p.raise, event: false },
        { name: "aimed", length: p.hold, fixed: true },
      ] },
      groups: { action: [
        AutoMovieMotionHumanReach.arm({
          side: hand, stages: [sight(stock(p.crossbow), p.goal, "aimed", "end")],
        }),
        AutoMovieMotionHumanCustody.prepareCarry({ prop: p.crossbow, sides: [hand], start: "start", end: "end" }),
      ] },
    }));
  }

  export function shoot(p: IShoot): IAutoMovieMotionHumanPlay {
    const bow: IAutoMovieMotionHumanEffectorHeld = stock(p.crossbow);
    return rangedPlay("shoot", p.hand ?? { type: "holder", prop: p.crossbow }, (hand) => ({
      decisive: "break", yields: freeArm(hand),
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
        ...(p.bolt === undefined ? [] : [AutoMovieMotionHumanCustody.loose({
          prop: p.bolt, time: "break", line: { type: "own", from: "nock", to: "tip" }, speed: p.speed,
        })]),
      ] },
    }));
  }

  function stock(prop: string): IAutoMovieMotionHumanEffectorHeld {
    return { type: "held", prop, site: "grip", axis: { from: "butt", to: "rail" } };
  }
}
