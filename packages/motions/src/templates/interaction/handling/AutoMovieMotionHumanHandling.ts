import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDrawFromCarrier,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanCarrierDraw } from "../../../internal/carrier-draw/prepareHumanCarrierDraw";
import { prepareHumanPlay } from "../../../internal/instrument-performance/prepareHumanPlay";
import { CARRIER_PICKUP_CUTS } from "../../../internal/pickup/CARRIER_PICKUP_CUTS";
import { PICKUP_CUTS } from "../../../internal/pickup/PICKUP_CUTS";
import { prepareHumanPickUp } from "../../../internal/pickup/prepareHumanPickUp";
import { prepareHumanSiteBring } from "../../../internal/prop-handling/prepareHumanSiteBring";
import { PUT_DOWN_CUTS } from "../../../internal/put-down/PUT_DOWN_CUTS";
import { prepareHumanPutDown } from "../../../internal/put-down/prepareHumanPutDown";
import { prepareHumanPutDownAperture } from "../../../internal/put-down/prepareHumanPutDownAperture";
import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

/** Taking, placing, pouring and playing things with the hands. */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Pour from a held vessel into a placed receiver.
   *
   * The vessel comes over the receiver's mouth upright, tips about its lip and
   * stays tipped from `flowStart`, the decisive event, to `flowEnd`. It then
   * rights, and the hand carries it back.
   *
   * @param context The vessels, the holding hand, the tilt, the gap and the
   *   stages' seconds.
   * @returns The prepared pour or its findings.
   * @mechanics delegated
   */
  export function pour(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      source,
      target,
      hand = "right",
      tilt,
      gap,
      timing,
    }: IAutoMovieMotionHumanPour.IParams = context.params;
    const lip: IAutoMovieMotionHumanEffectorHeld = {
      type: "held",
      prop: source,
      site: "lip",
    };
    const mouth: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: target,
      site: "mouth",
    };
    const above: IAutoMovieMotionFrameTargetProportional = {
      type: "proportional",
      of: { type: "site", entity: source, site: "lip" },
      axes: "heading",
      x: { from: mouth },
      y: { from: mouth, metres: gap },
      z: { from: mouth },
    };
    const upright: IAutoMovieMotionHumanEffectorGoal = {
      effector: lip,
      target: above,
      align: "frame",
      freedom: { type: "fixed" },
      track: "frozen",
    };
    pourMotion ??= AutoMovieMotionCompiler.human<PourPhase>({
      type: "human",
      timing: { type: "input" },
      base: { type: "entered", props: {} },
      parts: [
        { type: "input", operation: "reachArm", index: 0 },
        { type: "input", operation: "custodyCarry", index: 1 },
      ],
      policy: { decisive: "flowStart" },
    });
    return pourMotion(context, {
      timing: {
        phases: [
          { name: "approachStart", length: timing.approach },
          { name: "tipStart", length: timing.tip },
          { name: "flowStart", length: timing.flow },
          { name: "flowEnd", length: timing.right },
          { name: "retreatStart", length: timing.retreat },
        ],
      },
      operands: [
        {
          type: "reachArm",
          props: {
            side: hand,
            stages: [
              { type: "goal", goal: upright, start: "tipStart" },
              {
                type: "goal",
                goal: { ...upright, target: { ...above, pitch: tilt } },
                start: "flowStart",
                end: "flowEnd",
              },
              { type: "goal", goal: upright, start: "retreatStart" },
            ],
            back: "end",
          },
        },
        {
          type: "custodyCarry",
          props: { prop: source, sides: [hand], start: "start", end: "end" },
        },
      ],
    });
  }

  /**
   * Before closure the hand may abandon the pickup. After lifting it keeps the grip.
   *
   * @returns A fresh copy of the cut table.
   */
  export function pickUpCuts(): IAutoMovieMotionHumanPreparedCuts {
    return structuredClone(PICKUP_CUTS);
  }

  /**
   * The empty hand may leave for standing or walking once the fingers have opened.
   *
   * @returns A fresh copy of the cut table.
   */
  export function putDownCuts(): IAutoMovieMotionHumanPreparedCuts {
    return structuredClone(PUT_DOWN_CUTS);
  }

  /**
   * Take a prop by one of its handles, lift it and bring it to a carry.
   *
   * `gripClosed` is decisive. The hand loads the prop, raises it from `liftOff`
   * to `lifted` and has it at the carry at `upright`. With a lift of 0 the hand
   * takes the grip in place and `lifted` coincides with `gripClosed`. State a
   * lift of 0 for a second hand that steadies a prop the other hand holds.
   *
   * @param context The prop, its handle, the hand and the lift.
   * @returns The prepared pickup or its findings.
   * @mechanics delegated
   */
  export function pickUp(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanPickUp(context);
  }

  /**
   * Take a displayed object from a carrier with the grip of {@link pickUp}.
   *
   * A cut to a stand or to another carrier pickup keeps the grip from
   * `gripClosed` on, so state a lift of 0 when a later action moves the prop off
   * the display.
   *
   * @param context The displayed object, its handle, the hand and the lift.
   * @returns The prepared pickup or its findings.
   * @mechanics delegated
   */
  export function takeFromCarrier(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanPickUp(context, CARRIER_PICKUP_CUTS);
  }

  /**
   * Draw a held object out of its carrier along the carrier's line, such as a
   * sword out of its scabbard.
   *
   * The hand already holds the seated object (`takeFromCarrier` with no lift).
   * The object moves from the carrier's seat to its opening, which it reaches at
   * `drawn`, the decisive event.
   *
   * @param context The object, the hand and the carrier's seat and opening.
   * @returns The prepared draw or its findings.
   * @mechanics delegated
   */
  export function drawFromCarrier(
    context: IAutoMovieMotionHumanActionContext<Omit<IAutoMovieMotionHumanDrawFromCarrier, "pull">>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCarrierDraw(context);
  }

  /**
   * Set a held prop at a world mark, on one of the performer's bones or on
   * another prop's socket.
   *
   * The prop bears on its destination at `placed`, the decisive event, where a
   * bone or a socket takes custody of it. The fingers have opened by `release`,
   * and the hand returns.
   *
   * @param context The held prop, the hand and the destination.
   * @returns The prepared placement or its findings.
   * @mechanics delegated
   */
  export function putDown(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPutDown.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanPutDown(context);
  }

  /**
   * Put a held prop through a receptacle's opening into its seat, such as a blade
   * back into its scabbard.
   *
   * The prop passes the receptacle's `approach` stops, its opening at `aperture`
   * and its `insertion` stops in order, and mounts on the seat at `placed`, the
   * decisive event. The fingers have opened by `release`.
   *
   * @param context The held prop, the hand and the receptacle's sites.
   * @returns The prepared placement or its findings.
   * @mechanics delegated
   */
  export function putDownAperture(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCustody.IPutDownAperture>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanPutDownAperture(context);
  }

  /**
   * State {@link putDown} as a step of a chain.
   *
   * @param params The held prop, the hand and the destination.
   * @returns The playing.
   */
  export function putDownPlaying(
    params: IAutoMovieMotionHumanPutDown.IParams,
  ): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanPutDown.IParams> {
    return { name: "putDown", template: putDown, params };
  }

  /**
   * Play an instrument's keys or strings, with an optional pedal.
   *
   * The hands approach until `play`, from which the score's seconds count. They
   * press `press1` through `pressN`, and `press1` is decisive. Name a piano's keys
   * by MIDI number, such as `key60` for middle C. A fretted instrument may ride a
   * seated thigh or a shoulder strap, which the player enters with.
   *
   * Leave the playing hands free and put the pedal foot on the released pedal. Its
   * presses count from the action's start and emit `down<n>` and `up<n>`.
   *
   * @param context The instrument, the notes and the optional pedal and support.
   * @returns The prepared passage or its findings.
   * @mechanics delegated
   */
  export function play(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlay>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanPlay(context, context.params);
  }

  /**
   * Pluck a passage on an open-string harp, as {@link play} plays a score.
   *
   * Its sites are named by MIDI number, such as `string69` for A4. A hand that the
   * score does not use keeps what it holds.
   *
   * @param context The harp, the notes and the hands.
   * @returns The prepared passage or its findings.
   * @see https://github.com/cuthbertLab/music21/blob/40e95ae567fe8b8e35317447dc74d5cdbb2fb83d/music21/pitch.py#L2368-L2399 for MIDI pitch numbering.
   * @mechanics delegated
   */
  export function harp(
    context: IAutoMovieMotionHumanActionContext<IHarp>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { prop, ...passage }: IHarp = context.params;
    return prepareHumanPlay(context, {
      ...passage,
      instrument: { type: "strings", prop },
    });
  }

  /**
   * Bring a site of each held prop to a frame and hold it there, such as a pen's
   * tip above the paper or a knife's blade onto the food while the fork goes in
   * beside it.
   *
   * The sites arrive together at `brought`, the decisive event, and stay for
   * `hold` seconds. Play the held tool's own action next.
   *
   * @param context The held props, their sites and targets, and the hold.
   * @returns The prepared movement or its findings.
   * @mechanics delegated
   */
  export function bring(
    context: IAutoMovieMotionHumanActionContext<IBring>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanSiteBring(context);
  }

  /** Held sites brought to frames, by hand. */
  export interface IBring {
    /** Each bringing hand's held prop, its site and the frame it goes to. */
    hands: Partial<Record<AutoMovieHumanSide, IBringHand>>;
    /** The targets' width for the aimed movement, metres; 0 (a point) when absent. */
    width?: number;
    /**
     * Seconds the sites stay on their frames, at least 0; 0 when absent.
     *
     * @minimum 0
     */
    hold?: number;
  }

  /** One hand's held site and the frame it is brought to. */
  export interface IBringHand {
    /** The prop the hand holds at entry. */
    prop: string;
    /** The prop's site brought to the target, such as a pen's tip. */
    site: string;
    /** The frame the site's frame meets. */
    target: IAutoMovieMotionFrameTarget;
    /** How the site's frame meets the target's; `frame` (coincide) when absent. */
    align?: IAutoMovieMotionGoal<IAutoMovieMotionHumanEffectorHeld>["align"];
  }

  /** An open-string passage on a staged harp. */
  export interface IHarp extends Omit<
    IAutoMovieMotionHumanPlay,
    "instrument" | "pedal"
  > {
    /** Independently supported harp with `string<MIDI number>` sites. */
    prop: string;
  }
}

type PourPhase =
  | "approachStart"
  | "tipStart"
  | "flowStart"
  | "flowEnd"
  | "retreatStart";

let pourMotion:
  | ReturnType<typeof AutoMovieMotionCompiler.human<PourPhase>>
  | undefined;
