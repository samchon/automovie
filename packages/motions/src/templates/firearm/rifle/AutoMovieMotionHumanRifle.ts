import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanChance,
  IAutoMovieMotionHumanCue,
  IAutoMovieMotionHumanCueTrack,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanReachGoalStage,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanWeaponPresent,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
} from "@automovie/interface";

import { defineHumanCuts } from "../../../internal/action-cuts/defineHumanCuts";
import { layOnLine } from "../../../internal/aimed-line/layOnLine";
import { sightLine } from "../../../internal/aimed-line/sightLine";
import type { ILayeredAction } from "../../../internal/layered-action/ILayeredAction";
import { performSided } from "../../../internal/layered-action/performSided";
import { THEN_OPERAND } from "../../../internal/layered-action/THEN_OPERAND";
import { RIFLE_BLADED_YAW } from "../../../internal/rifle-drill/RIFLE_BLADED_YAW";
import { RIFLE_DRILL_POSES } from "../../../internal/rifle-drill/RIFLE_DRILL_POSES";
import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanTrunk } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";

/**
 * Infantry drill with a two-handed rifle, and the drum and orders of a line
 * volley.
 *
 * The trigger hand keeps the rifle's `grip`, the other hand holds `foreEnd`,
 * and the `butt` sits in the pocket of the shooting shoulder (Hardee 1855; US
 * Army FM 3-22.9). The legs keep the entered posture, so a standing and a
 * kneeling rank do the same drill.
 */
export namespace AutoMovieMotionHumanRifle {
  /** What every act of the drill takes. */
  export interface IRifleAction {
    /** The held rifle. */
    rifle: string;

    /** The trigger hand, which holds `grip`; the dominant hand when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * What is aimed at or faced; a point 10 m ahead on the heading when
     * absent.
     */
    target?: IAutoMovieMotionTarget;
  }

  /** A rifle brought across the chest. */
  export interface IMakeReady extends IRifleAction {
    /**
     * Seconds held once there, at least 0; 0.5 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** A rifle shouldered on the line of aim. */
  export interface IPresentRifle extends IRifleAction {
    /**
     * Seconds held once there, at least 0; 1 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** What a trigger press does: fires, fails, or fails at a rate. */
  export type FireOutcome = "fire" | "misfire" | "seeded";

  /** One trigger press on a shouldered rifle. */
  export interface IFireRifle extends IRifleAction {
    /**
     * What the press does; `fire` when absent. `seeded` fails at `misfireRate`.
     * A chance fails when it falls, such as the one `prepareVolleyTrack`
     * returns for a line.
     */
    outcome?: FireOutcome | IAutoMovieMotionHumanChance;

    /**
     * The probability that a `seeded` press fails; 0.05 when absent (US
     * Ordnance percussion cap trials; Bilby 1996).
     *
     * @minimum 0
     * @maximum 1
     */
    misfireRate?: number;

    /**
     * Seconds held after the press is over, at least 0; 0 when absent.
     *
     * @minimum 0
     */
    hold?: number;

    /**
     * What leaves the muzzle, how fast, and how long after the trigger breaks.
     * Nothing is launched when absent.
     */
    shot?: IAutoMovieMotionHumanWeaponPresent.IWieldShot;
  }

  /** A trigger press that fails. */
  export type IMisfireRifle = Omit<
    IFireRifle,
    "outcome" | "misfireRate" | "shot"
  >;

  /** The drum and the orders of a line volley. */
  export interface IVolleyTrack {
    /** Drum beats per minute; 120, quick time, when absent (US Army TC 3-21.5). */
    bpm?: number;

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

  /**
   * Bring a held rifle diagonally across the chest, the trunk bladed toward the
   * shooting side.
   *
   * @param context The performer standing or kneeling with the rifle.
   * @returns The drill, `ready` decisive 0.65 s after the start (Hardee 1855).
   *   The head stays free.
   * @mechanics delegated
   */
  export function makeReady(
    context: IAutoMovieMotionHumanActionContext<IMakeReady>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performSided(context, trigger(context.params), (hand: AutoMovieHumanSide) =>
      wield(
        context,
        hand,
        "ready",
        [
          { name: "raise", length: 0.65, event: false },
          { name: "ready", length: context.params.hold ?? 0.5, fixed: true },
        ],
        [lay(context.params, hand, "ready", "ready")],
      ),
    );
  }

  /**
   * Seat a held rifle's butt in the shooting shoulder and lay the barrel on the
   * target.
   *
   * @param context The performer standing or kneeling with the rifle.
   * @returns The presentation, `presented` decisive 0.6 s after the start (US
   *   Army FM 3-22.9). The head stays free.
   * @mechanics delegated
   */
  export function presentRifle(
    context: IAutoMovieMotionHumanActionContext<IPresentRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performSided(context, trigger(context.params), (hand: AutoMovieHumanSide) =>
      wield(
        context,
        hand,
        "presented",
        [
          { name: "aim", length: 0.6, event: false },
          { name: "presented", length: context.params.hold ?? 1, fixed: true },
        ],
        [lay(context.params, hand, "aim", "presented")],
      ),
    );
  }

  /**
   * Press the trigger of a shouldered rifle.
   *
   * When it fires, the trigger breaks at `break`, 0.12 s after the start. The
   * round leaves after the lock time, at `launch` when there is one. The muzzle
   * rises 6° against the shoulder for 0.08 s to `risen` and is back on the line
   * 0.28 s later. When it fails, `misfire` stands in place of `break`, with no
   * recoil.
   *
   * @param context The performer standing or kneeling with the rifle.
   * @returns The press, `break` or `misfire` decisive. The head stays free.
   * @mechanics delegated
   */
  export function fireRifle(
    context: IAutoMovieMotionHumanActionContext<IFireRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const outcome: FireOutcome | IAutoMovieMotionHumanChance =
      context.params.outcome ?? "fire";
    if (outcome === "misfire") return misfireRifle(context);
    return performSided(context, trigger(context.params), (hand: AutoMovieHumanSide) =>
      outcome === "fire"
        ? discharge(context, hand)
        : {
            ...discharge(context, hand),
            instead: {
              when:
                outcome === "seeded"
                  ? {
                      type: "rate",
                      key: "rifle.misfire",
                      rate: context.params.misfireRate ?? 0.05,
                      source: {
                        type: "cited",
                        citation:
                          "US Ordnance percussion cap reliability trials (~5% misfire rate; Bilby 1996, Civil War Firearms)",
                      },
                    }
                  : outcome,
              play: fail(context, hand),
            },
          },
    );
  }

  /**
   * Press the trigger of a shouldered rifle whose cap fails: the barrel dips
   * with the press and stays on the line without recoil.
   *
   * @param context The performer standing or kneeling with the rifle.
   * @returns The failed press, `misfire` decisive. The head stays free.
   * @mechanics delegated
   */
  export function misfireRifle(
    context: IAutoMovieMotionHumanActionContext<IMisfireRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return performSided(context, trigger(context.params), (hand: AutoMovieHumanSide) =>
      fail(context, hand),
    );
  }

  /**
   * Declare the drum, the words of command and the failing caps of a line
   * volley.
   *
   * @param props The tempo, the beats, the orders, the soldiers and the seed.
   * @returns The cue tracks for the performance's `cues`, and the chance every
   *   soldier's shot shares.
   */
  export function prepareVolleyTrack(props: IVolleyTrack): IVolleyTracked {
    return {
      drum: {
        type: "beats",
        beats: {
          bpm: props.bpm ?? 120,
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

  /** A press that fires. */
  function discharge(
    context: IAutoMovieMotionHumanActionContext<IFireRifle>,
    hand: AutoMovieHumanSide,
  ): ILayeredAction<string> {
    const p: IFireRifle = context.params;
    const lock: number = p.shot?.lock ?? 0;
    const leaves: string = lock > 0 ? "launch" : "break";
    const held: boolean = (p.hold ?? 0) > 0;
    const action: ILayeredAction<string> = wield(
      context,
      hand,
      "break",
      [
        { name: "press", length: 0.12, event: false },
        ...(lock > 0 ? [{ name: "break", length: lock, fixed: true }] : []),
        { name: leaves, length: 0.08, fixed: true },
        { name: "risen", length: 0.28, fixed: true },
        ...(held ? [{ name: "recovered", length: p.hold!, fixed: true }] : []),
      ],
      [
        lay(p, hand, "aim", "break", leaves),
        lay(p, hand, "recoil", "risen"),
        lay(p, hand, "aim", held ? "recovered" : "end"),
      ],
    );
    if (p.shot === undefined) return action;
    return {
      ...action,
      effects: [
        ...action.effects!,
        AutoMovieMotionHumanCustody.loose({
          prop: p.shot.prop,
          time: leaves,
          line: { type: "mouth", prop: p.rifle, site: "muzzle" },
          speed: p.shot.speed,
        }),
      ],
    };
  }

  /** A press that fails. */
  function fail(
    context: IAutoMovieMotionHumanActionContext<IMisfireRifle>,
    hand: AutoMovieHumanSide,
  ): ILayeredAction<string> {
    const p: IMisfireRifle = context.params;
    return wield(
      context,
      hand,
      "misfire",
      [
        { name: "press", length: 0.12, event: false },
        { name: "misfire", length: 0.36, fixed: true },
        { name: "held", length: p.hold ?? 0, fixed: true, event: false },
      ],
      [lay(p, hand, "misfire", "misfire"), lay(p, hand, "aim", "end")],
    );
  }

  /** The rifle's bore laid at a drill pose from the shooting shoulder. */
  function lay(
    p: IRifleAction,
    hand: AutoMovieHumanSide,
    pose: keyof (typeof RIFLE_DRILL_POSES)["right"],
    start: string,
    end?: string,
  ): IAutoMovieMotionHumanReachGoalStage<string> {
    const bore: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: p.rifle,
      site: "butt",
      axis: { from: "butt", to: "muzzle" },
    };
    return layOnLine(
      bore,
      sightLine(`${hand}UpperArm`, p.target),
      RIFLE_DRILL_POSES[hand][pose],
      start,
      end,
    );
  }

  /** Both hands on the rifle and the trunk bladed while the rifle is laid. */
  function wield(
    context: IAutoMovieMotionHumanActionContext<IRifleAction>,
    hand: AutoMovieHumanSide,
    decisive: string,
    phases: ILayeredAction<string>["timing"]["phases"],
    stages: readonly IAutoMovieMotionHumanReachGoalStage<string>[],
  ): ILayeredAction<string> {
    const { rifle }: IRifleAction = context.params;
    const support: AutoMovieHumanSide = hand === "right" ? "left" : "right";
    return {
      decisive,
      interrupts: CUTS,
      yields: ["head"],
      timing: { phases },
      body: [
        AutoMovieMotionHumanTrunk.turn({
          start: "start",
          end: "end",
          rise: { start: "start", end: decisive },
          fall: 0,
          by: {
            type: "yaw",
            degrees: hand === "right" ? -RIFLE_BLADED_YAW : RIFLE_BLADED_YAW,
            from: "hips",
          },
          righting: true,
        }),
      ],
      limbs: [AutoMovieMotionHumanReach.arm({ side: hand, stages })],
      effects: [
        AutoMovieMotionHumanCustody.prepareCarry({
          prop: rifle,
          sides: [hand],
          start: "start",
          end: "end",
        }),
        {
          type: "holdsProp",
          side: support,
          prop: rifle,
          [THEN_OPERAND]: AutoMovieMotionHumanCustody.prepareCarry({
            prop: rifle,
            sides: [support],
            start: "start",
            end: "end",
          }),
          otherwise: AutoMovieMotionHumanGrip.on({
            side: support,
            target: { type: "site", entity: rifle, site: "foreEnd" },
            along: "nearest",
            time: decisive,
            take: false,
          }),
        },
      ],
    };
  }

  /** The trigger hand: the named one, or the dominant hand. */
  function trigger(
    p: IRifleAction,
  ): AutoMovieHumanSide | IAutoMovieMotionHumanSideRule {
    return p.hand ?? { type: "dominant", limb: "hand" };
  }

  const CUTS: ReturnType<typeof defineHumanCuts> = defineHumanCuts({
    rows: [
      {
        target: "any",
        window: { start: 1, end: 1 },
        keep: ["stanceFoot", "grip"],
      },
    ],
  });
}
