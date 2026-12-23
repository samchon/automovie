import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanChance,
  IAutoMovieMotionHumanCue,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanWeaponPresent,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { rangedPlay } from "../../../internal/play/rangedPlay";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Binding = rangedPlay.Binding;
const { sight } = rangedPlay;

/** Rifle drill with authored seconds and butt frames whose +Y follows the bore. */
export namespace AutoMovieMotionHumanRifle {
  export interface IRifleAction {
    rifle: string;
    hand?: AutoMovieHumanSide;
    /** Support-hand fore-end affordance id on the rifle; `"foreEnd"` when absent. */
    foreEnd?: string;
    goal: IAutoMovieMotionFrameTarget;
    /** Signed trunk turn from the hips in degrees. */
    yaw: number;
    hold: number;
  }

  export interface IRaise extends IRifleAction {
    raise: number;
  }

  export interface IMisfireRifle extends IRifleAction {
    press: number;
    misfire: IMisfire;
  }

  export interface IMisfire {
    goal: IAutoMovieMotionFrameTarget;
    recover: number;
  }

  export interface IDischarge extends IRifleAction {
    press: number;
    recoil: IAutoMovieMotionFrameTarget;
    rise: number;
    recover: number;
    shot?: IAutoMovieMotionHumanWeaponPresent.IWieldShot;
  }

  export type IFireRifle = IDischarge & (
    | { outcome?: "fire" }
    | { outcome: IAutoMovieMotionHumanChance; misfire: IMisfire }
  );

  /** The drum and the orders of a line volley. */
  export interface IVolleyTrack {
    /** Drum beats per minute; quick time is 120 (US Army TC 3-21.5). */
    bpm: number;

    /**
     * How many beats the drum plays.
     *
     * @exclusiveMinimum 0
     */
    beats: number;

    /** The film second of the first beat; 0 when absent. */
    drumStart?: number;

    /** Beats in a bar; 4 when absent. */
    meter?: number;

    /** The officer's words of command in film order. */
    orders: readonly IAutoMovieMotionHumanCue.IOrder[];

    /** The soldiers whose caps may fail. */
    soldiers?: readonly string[];

    /**
     * How many of them fail, at most their number; 0 when absent.
     *
     * @minimum 0
     */
    misfireCount?: number;

    /** The seed that picks them; `line-volley` when absent. */
    seed?: string;
  }

  /** The cues of a line volley. */
  export interface IVolleyTracked {
    /** The drum's beats and downbeats. */
    drum: IAutoMovieMotionHumanCueTrack;

    /** The caution and the execution of each word of command. */
    commands: IAutoMovieMotionHumanCueTrack;

    /**
     * The chance that a soldier's cap fails. Give it to every soldier's
     * `fireRifle` as its `outcome`.
     */
    misfires: IAutoMovieMotionHumanChance.IDrawn;
  }

  export function makeReady(p: IRaise): IAutoMovieMotionHumanPlay {
    return raise("makeReady", "raise", "ready", p);
  }

  export function presentRifle(p: IRaise): IAutoMovieMotionHumanPlay {
    return raise("presentRifle", "aim", "presented", p);
  }

  function raise(name: string, approach: string, event: string, p: IRaise): IAutoMovieMotionHumanPlay {
    return rangedPlay(name, p.hand ?? { type: "dominant", limb: "hand" }, (hand) =>
      wield(p, hand, event, [
        { name: approach, length: p.raise, event: false },
        { name: event, length: p.hold, fixed: true },
      ], [sight(bore(p.rifle), p.goal, event, "end")]));
  }

  /** A rate or shared draw replaces the whole discharge, including its projectile. */
  export function fireRifle(p: IFireRifle): IAutoMovieMotionHumanPlay {
    const gun: IAutoMovieMotionHumanEffectorHeld = bore(p.rifle);
    return rangedPlay("fireRifle", p.hand ?? { type: "dominant", limb: "hand" }, (hand) => ({
      ...wield(p, hand, "break", [
        { name: "press", length: p.press, event: false },
        { name: "break", length: p.shot?.lock ?? 0, fixed: true },
        { name: "launch", length: p.rise, fixed: true },
        { name: "risen", length: p.recover, fixed: true },
        { name: "recovered", length: p.hold, fixed: true },
      ], [
        sight(gun, p.goal, "break", "launch"),
        sight(gun, p.recoil, "risen"),
        sight(gun, p.goal, "recovered", "end"),
      ], p.shot === undefined ? [] : [AutoMovieMotionHumanCustody.loose({
        prop: p.shot.prop, time: "launch",
        line: { type: "mouth", prop: p.rifle, site: "muzzle" }, speed: p.shot.speed,
      })]),
      ...("misfire" in p ? { instead: { when: p.outcome, play: fail(p, hand) } } : {}),
    }));
  }

  export function misfireRifle(p: IMisfireRifle): IAutoMovieMotionHumanPlay {
    return rangedPlay("misfireRifle", p.hand ?? { type: "dominant", limb: "hand" },
      (hand) => fail(p, hand));
  }

  function fail(p: IMisfireRifle, hand: AutoMovieHumanSide): Binding {
    const gun: IAutoMovieMotionHumanEffectorHeld = bore(p.rifle);
    return wield(p, hand, "misfire", [
      { name: "press", length: p.press, event: false },
      { name: "misfire", length: p.misfire.recover, fixed: true },
      { name: "held", length: p.hold, fixed: true, event: false },
    ], [sight(gun, p.misfire.goal, "misfire"), sight(gun, p.goal, "held", "end")]);
  }

  function bore(prop: string): IAutoMovieMotionHumanEffectorHeld {
    return { type: "held", prop, site: "butt", axis: { from: "butt", to: "muzzle" } };
  }

  function wield(
    p: IRifleAction, hand: AutoMovieHumanSide, decisive: string,
    phases: readonly IAutoMovieMotionHumanPhases.IPhase[],
    stages: readonly IAutoMovieMotionHumanReachGoalStage<string>[],
    effects: readonly IAutoMovieMotionHumanOperand[] = [],
  ): Binding {
    const support: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return {
      decisive, yields: ["head"], timing: { phases },
      interrupts: { any: [{
        window: { start: 1, end: 1 }, keep: ["stanceFoot", "grip"], kind: "inertialize", entry: 0,
      }] },
      groups: { action: [
        AutoMovieMotionHumanTrunk.turn({
          start: "start", end: "end", rise: { start: "start", end: decisive }, fall: 0,
          by: { type: "yaw", degrees: p.yaw, from: "hips" }, righting: true,
        }),
        AutoMovieMotionHumanReach.arm({ side: hand, stages }),
        AutoMovieMotionHumanCustody.prepareCarry({ prop: p.rifle, sides: [hand], start: "start", end: "end" }),
        AutoMovieMotionHumanCustody.holdsProp({
          side: support, prop: p.rifle,
          operation: AutoMovieMotionHumanCustody.prepareCarry({
            prop: p.rifle, sides: [support], start: "start", end: "end",
          }),
          otherwise: AutoMovieMotionHumanGrip.on({
            side: support, target: { type: "site", entity: p.rifle, site: p.foreEnd ?? "foreEnd" },
            time: decisive, take: false,
          }),
        }),
        ...effects,
      ] },
    };
  }

  export function prepareVolleyTrack(props: IVolleyTrack): IVolleyTracked {
    return {
      drum: {
        type: "beats",
        beats: {
          bpm: props.bpm,
          count: props.beats,
          start: props.drumStart,
          meter: props.meter,
        },
      },
      commands: { type: "orders", orders: props.orders },
      misfires: {
        type: "drawn",
        key: "rifle.misfire",
        among: props.soldiers ?? [],
        count: props.misfireCount ?? 0,
        seed: props.seed ?? "line-volley",
      },
    };
  }
}
