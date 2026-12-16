import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCue,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionTarget,
  IAutoMovieResult,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import { prepareHumanRifleFire } from "../../../internal/rifle-drill/prepareHumanRifleFire";
import { prepareHumanRifleMakeReady } from "../../../internal/rifle-drill/prepareHumanRifleMakeReady";
import { prepareHumanRifleMisfire } from "../../../internal/rifle-drill/prepareHumanRifleMisfire";
import { prepareHumanRiflePresent } from "../../../internal/rifle-drill/prepareHumanRiflePresent";
import { prepareHumanRifleVolleyTrack } from "../../../internal/rifle-drill/prepareHumanRifleVolleyTrack";

/**
 * Two-handed percussion-rifle infantry drill and line-volley coordination:
 * making ready, presenting on the line of aim, firing or misfiring with
 * shouldered recoil control, and preparing synchronized drum-cadence and
 * command-of-execution tracks.
 *
 * Each act preserves the entered base (`AutoMovieMotionHumanBase.entered`), so
 * both standing and kneeling ranks execute the same drill. The trigger hand
 * carries the rifle by `grip` while the support hand braces `foreEnd` and the
 * `butt` seats inboard in the shooting shoulder pocket (Hardee 1855; US Army
 * FM 3-22.9).
 */
export namespace AutoMovieMotionHumanRifle {
  /** Shared inputs for a two-handed percussion-rifle drill action. */
  export interface IRifleAction {
    /** The held percussion rifle's prop subject id. */
    rifle: string;

    /** The trigger hand carrying `grip`; `right` when absent. */
    hand?: AutoMovieHumanSide;

    /**
     * What is aimed at or faced; a point 10 m ahead on the heading when
     * absent.
     */
    target?: IAutoMovieMotionTarget;
  }

  /** Bringing a two-handed percussion rifle to the diagonal ready carriage. */
  export interface IMakeReady extends IRifleAction {
    /**
     * Seconds held once the ready carriage is reached, at least 0; 0.5 when
     * absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** Shouldering a two-handed percussion rifle onto the line of aim. */
  export interface IPresentRifle extends IRifleAction {
    /**
     * Seconds held on the line of aim once presented, at least 0; 1 when
     * absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** Selected or seeded outcome for a rifle trigger press. */
  export type FireOutcome = "fire" | "misfire" | "seeded";

  /** One trigger press on a shouldered percussion rifle. */
  export interface IFireRifle extends IRifleAction {
    /**
     * Outcome rule resolved before geometry: `"fire"` (default), `"misfire"`,
     * or `"seeded"` drawing deterministically from `misfireRate`.
     */
    outcome?: FireOutcome;

    /**
     * Misfire probability in [0, 1] used when `outcome` is `"seeded"`; 0.05
     * when absent (US Ordnance percussion cap trials; Bilby 1996).
     *
     * @minimum 0
     * @maximum 1
     */
    misfireRate?: number;

    /**
     * Extra seconds held after recovery or misfire, at least 0; 0 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** Explicit misfire row inputs (fixes `outcome` to `"misfire"`). */
  export type IMisfireRifle = Omit<IFireRifle, "outcome" | "misfireRate">;

  /** Inputs for preparing a synchronized drum-cadence and volley command track. */
  export interface IVolleyTrack {
    /** Drum cadence in beats per minute; 120 when absent (US Army TC 3-21.5). */
    bpm?: number;

    /**
     * Positive count of drum beats to emit.
     *
     * @exclusiveMinimum 0
     */
    beats: number;

    /** First drum beat film second; 0 when absent. */
    drumStart?: number;

    /** Beats per bar for downbeat cues; 4 when absent. */
    meter?: number;

    /** Officer words of command in film order (`halt`, `makeReady`, `present`, `fire`). */
    orders: readonly IAutoMovieMotionHumanCue.IOrder[];

    /** Roster of firing soldier subject ids for seeded misfire selection. */
    soldiers?: readonly string[];

    /** Exact number of seeded misfires to choose from `soldiers`; 0 when absent. */
    misfireCount?: number;

    /** Take seed governing deterministic misfire selection; `"line-volley"` when absent. */
    seed?: string;
  }

  /** A prepared line-volley cue package. */
  export interface IVolleyTracked {
    /** Beat and downbeat cadence cues. */
    drum: readonly IAutoMovieScheduleCue[];

    /** Preparatory caution and execution word cues. */
    commands: readonly IAutoMovieScheduleCue[];

    /** The soldier subject ids chosen to misfire. */
    misfires: ReadonlySet<string>;
  }

  /** Prepared drum beat cues, officer command track, and seeded misfire roster. */
  export interface IPreparedVolleyTrack {
    /** Drum cadence cues (`downbeat` and `beat`) for marching and drummer sync. */
    drum: readonly IAutoMovieScheduleCue[];

    /** Officer command cues (`${word}Caution` and `${word}`) for soldier reaction sync. */
    commands: readonly IAutoMovieScheduleCue[];

    /** Deterministic subset of soldier subject ids selected to misfire. */
    misfires: ReadonlySet<string>;
  }

  /**
   * Bring a held percussion rifle to the diagonal ready carriage across the
   * chest, bracing the fore-end with the support hand and blading the torso.
   *
   * Reaches `ready` at 0.65 s (scaled by performer skill, Hardee 1855) and
   * holds for `hold` seconds. Works on both standing and kneeling entries.
   *
   * @param context The standing or kneeling entry holding the rifle.
   * @returns The prepared ready drill, decisive at `ready`, or findings.
   * @mechanics delegated
   */
  export function makeReady(
    context: IAutoMovieMotionHumanActionContext<IMakeReady>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanRifleMakeReady(context);
  }

  /**
   * Seat a held percussion rifle's butt in the shooting shoulder pocket and
   * align the barrel onto the target with the support hand on `foreEnd`.
   *
   * Reaches `presented` at 0.60 s (scaled by performer skill, US Army FM
   * 3-22.9) and holds for `hold` seconds. Works on both standing and kneeling
   * entries (such as the kneeling front rank of an infantry square).
   *
   * @param context The standing or kneeling entry holding the rifle.
   * @returns The prepared presentation, decisive at `presented`, or findings.
   * @mechanics delegated
   */
  export function presentRifle(
    context: IAutoMovieMotionHumanActionContext<IPresentRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanRiflePresent(context);
  }

  /**
   * Press the trigger of a shouldered percussion rifle, producing either a
   * recoiling discharge or a non-recoiling misfire according to `outcome`.
   *
   * On `"fire"`, emits decisive `break` at 0.12 s (scaled by skill), rises 6
   * degrees in shouldered recoil to `risen` (+0.08 s), and recovers onto the
   * line of aim (+0.28 s). On `"misfire"`, emits decisive `misfire` at 0.12 s
   * with no `break`, `risen`, or recoil kick. On `"seeded"`, draws the outcome
   * deterministically via `AutoMovieMotionHumanVariation.choice`.
   *
   * @param context The standing or kneeling entry holding the rifle.
   * @returns The prepared shot or misfire, or findings.
   * @mechanics delegated
   */
  export function fireRifle(
    context: IAutoMovieMotionHumanActionContext<IFireRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanRifleFire(context);
  }

  /**
   * Row of {@link fireRifle} with `outcome` fixed to `"misfire"`: the cap
   * fails to discharge, emitting `misfire` without recoil or `break`/`risen`.
   *
   * @param context The standing or kneeling entry holding the rifle.
   * @returns The prepared misfire, decisive at `misfire`, or findings.
   * @mechanics delegated
   */
  export function misfireRifle(
    context: IAutoMovieMotionHumanActionContext<IMisfireRifle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanRifleMisfire(context);
  }

  /**
   * Prepare the synchronized drum-cadence beats, officer command track
   * (`AutoMovieMotionHumanCue.beats` + `AutoMovieMotionHumanCue.orders`), and
   * deterministic seeded misfire selection for an infantry line volley.
   *
   * @param props Tempo, beat count, drill orders, soldier roster and seed.
   * @returns The prepared drum track, command track and misfire set, or findings.
   */
  export function prepareVolleyTrack(
    props: IVolleyTrack,
  ): IAutoMovieResult<IVolleyTracked, IAutoMovieMotionError, null> {
    return prepareHumanRifleVolleyTrack(props);
  }
}
