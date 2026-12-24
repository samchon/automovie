import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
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

import { rangedPlay } from "../../../internal/play/rangedPlay";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanSide } from "../../../primitives/human/body/AutoMovieMotionHumanSide";

type Binding = rangedPlay.Binding;
const { arm, levelled, pull, sight } = rangedPlay;

/**
 * Rifle drill with authored seconds. State where the butt is held, such as by
 * {@link shouldered}.
 */
export namespace AutoMovieMotionHumanRifle {
  export interface IRifleAction {
    rifle: string;
    hand?: AutoMovieHumanSide;
    /** Support-hand fore-end affordance id on the rifle; `"foreEnd"` when absent. */
    foreEnd?: string;
    /** Where the butt is held, +Y along the bore and +Z up from it. */
    goal: IAutoMovieMotionFrameTarget;
    /**
     * Degrees the chest turns from the hips so that the shoulder of the supporting hand
     * goes ahead, whichever hand that is; negative brings the firing one ahead.
     */
    blade: number;
    hold: number;
  }

  /** A place of the butt on the firing shoulder. */
  export interface IShoulder {
    /** How far it is from the shoulder joint toward the neck, a share of the arm. */
    readonly inward: number;

    /** How far it is above the joint, a share of the arm; negative below. */
    readonly up: number;

    /**
     * How far it is ahead of the joint, a share of the arm.
     *
     * @todo Waits for a contact of a prop's face with the skin of its holder that leaves
     *   its direction to an aim. Then that contact replaces this distance.
     */
    readonly ahead: number;

    /** Degrees the muzzle rises from the line to the mark; negative sinks. */
    readonly rise: number;
  }

  /**
   * Places of a butt: in the shoulder to aim, lowered with the muzzle up to be ready, at
   * the top of the kick and after a flinch. Authored choices.
   */
  export const SHOULDERS = {
    aim: { inward: 0.06, up: 0, ahead: 0.09, rise: 0 },
    ready: { inward: 0.06, up: -0.33, ahead: 0.14, rise: 25 },
    recoil: { inward: 0.06, up: 0.03, ahead: 0.06, rise: 8 },
    flinch: { inward: 0.06, up: -0.03, ahead: 0.09, rise: -4 },
  } as const satisfies Readonly<Record<string, IShoulder>>;

  /**
   * The place of a butt on the firing shoulder with the bore toward a mark. It goes with
   * the trunk and is stated in the shooter's own arm, so it fits every body.
   *
   * @param side The firing hand, whose shoulder takes the butt.
   * @param mark What the shooter aims at, its origin.
   * @param shoulder The place, such as `SHOULDERS.aim`.
   * @returns A goal of every rifle action, read live.
   */
  export function shouldered(
    side: AutoMovieHumanSide,
    mark: IAutoMovieMotionFrameTarget,
    shoulder: IShoulder,
  ): IAutoMovieMotionFrameTargetProportional {
    const { inward, up, ahead, rise } = shoulder;
    return levelled(
      {
        type: "proportional",
        of: { type: "place", name: "shoulder", side },
        x: arm(side === "left" ? -inward : inward),
        y: arm(up),
        z: arm(ahead),
      },
      mark,
      rise,
    );
  }

  /** What an action that presses the trigger takes. */
  export interface ITrigger {
    /** The trigger the index finger pulls; `trigger` when absent, and `null` pulls none. */
    trigger?: string | null;
  }

  export interface IRaise extends IRifleAction {
    raise: number;
  }

  export interface IMisfireRifle extends IRifleAction, ITrigger {
    press: number;
    misfire: IMisfire;
  }

  export interface IMisfire {
    goal: IAutoMovieMotionFrameTarget;
    recover: number;
  }

  export interface IDischarge extends IRifleAction, ITrigger {
    press: number;
    /**
     * Where the kick carries the butt, stated as `goal` is.
     *
     * @todo Waits for an impulse on a held prop that the hands, the shoulder and the trunk
     *   give way to. Then the impulse of the shot replaces this place and `rise`.
     */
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

  /**
   * Shoot once. The index finger pulls the trigger, which breaks at `break`, and lets it
   * out after the kick. A rate or shared draw replaces the whole discharge, including its
   * projectile.
   */
  export function fireRifle(p: IFireRifle): IAutoMovieMotionHumanPlay {
    const gun: IAutoMovieMotionHumanEffectorHeld = bore(p.rifle);
    return rangedPlay("fireRifle", p.hand ?? { type: "dominant", limb: "hand" }, (
      hand,
    ) => ({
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
      ], [
        ...pull(p.rifle, hand, p.trigger === undefined ? "trigger" : p.trigger, "break", "risen", "recovered"),
        ...(p.shot === undefined ? [] : [AutoMovieMotionHumanCustody.loose({
          prop: p.shot.prop, time: "launch",
          line: { type: "mouth", prop: p.rifle, site: "muzzle" }, speed: p.shot.speed,
        })]),
      ]),
      ...("misfire" in p ? { instead: { when: p.outcome, play: fail(p, hand) } } : {}),
    }));
  }

  /** Pull the trigger of a rifle whose cap fails: the shooter flinches and comes back to the aim. */
  export function misfireRifle(p: IMisfireRifle): IAutoMovieMotionHumanPlay {
    return rangedPlay(
      "misfireRifle",
      p.hand ?? { type: "dominant", limb: "hand" },
      (hand) => fail(p, hand),
    );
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

  function raise(
    name: string,
    approach: string,
    event: string,
    p: IRaise,
  ): IAutoMovieMotionHumanPlay {
    return rangedPlay(
      name,
      p.hand ?? { type: "dominant", limb: "hand" },
      (hand) =>
        wield(
          p,
          hand,
          event,
          [
            { name: approach, length: p.raise, event: false },
            { name: event, length: p.hold, fixed: true },
          ],
          [sight(bore(p.rifle), p.goal, event, "end")],
        ),
    );
  }

  function fail(p: IMisfireRifle, hand: AutoMovieHumanSide): Binding {
    const gun: IAutoMovieMotionHumanEffectorHeld = bore(p.rifle);
    return wield(
      p,
      hand,
      "misfire",
      [
        { name: "press", length: p.press, event: false },
        { name: "misfire", length: p.misfire.recover, fixed: true },
        { name: "held", length: p.hold, fixed: true, event: false },
      ],
      [sight(gun, p.misfire.goal, "misfire"), sight(gun, p.goal, "held", "end")],
      pull(
        p.rifle,
        hand,
        p.trigger === undefined ? "trigger" : p.trigger,
        "misfire",
        "misfire",
        "held",
      ),
    );
  }

  function bore(prop: string): IAutoMovieMotionHumanEffectorHeld {
    return {
      type: "held",
      prop,
      site: "butt",
      axis: { from: "butt", to: "muzzle" },
    };
  }

  function wield(
    p: IRifleAction, hand: AutoMovieHumanSide, decisive: string,
    phases: readonly IAutoMovieMotionHumanPhases.IPhase[],
    stages: readonly IAutoMovieMotionHumanReachGoalStage<string>[],
    effects: readonly IAutoMovieMotionHumanOperand[] = [],
  ): Binding {
    const support: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(hand);
    return {
      decisive,
      yields: ["head"],
      timing: { phases },
      interrupts: {
        any: [
          {
            window: { start: 1, end: 1 },
            keep: ["stanceFoot", "grip"],
            kind: "inertialize",
            entry: 0,
          },
        ],
      },
      groups: {
        action: [
          AutoMovieMotionHumanTrunk.turn({
            start: "start",
            end: "end",
            rise: { start: "start", end: decisive },
            fall: 0,
            by: {
              type: "yaw",
              degrees: hand === "right" ? -p.blade : p.blade,
              from: "hips",
            },
            righting: true,
          }),
          AutoMovieMotionHumanReach.arm({ side: hand, stages }),
          AutoMovieMotionHumanCustody.prepareCarry({
            prop: p.rifle,
            sides: [hand],
            start: "start",
            end: "end",
          }),
          AutoMovieMotionHumanCustody.holdsProp({
            side: support,
            prop: p.rifle,
            operation: AutoMovieMotionHumanCustody.prepareCarry({
              prop: p.rifle,
              sides: [support],
              start: "start",
              end: "end",
            }),
            otherwise: AutoMovieMotionHumanGrip.on({
              side: support,
              target: {
                type: "site",
                entity: p.rifle,
                site: p.foreEnd ?? "foreEnd",
              },
              time: decisive,
              take: false,
            }),
          }),
          ...effects,
        ],
      },
    };
  }
}
