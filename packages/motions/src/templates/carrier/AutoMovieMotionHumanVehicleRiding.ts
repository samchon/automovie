import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRide,
  IAutoMovieResult,
} from "@automovie/interface";

import { CARRIED_GLIDE } from "../../internal/vehicle-riding/CARRIED_GLIDE";
import { CARRIED_RIDE } from "../../internal/vehicle-riding/CARRIED_RIDE";
import { bicycleDismount } from "../../internal/vehicle-riding/bicycleDismount";
import { bicycleMount } from "../../internal/vehicle-riding/bicycleMount";
import { handlebarRide } from "../../internal/vehicle-riding/handlebarRide";
import { seatedRide } from "../../internal/vehicle-riding/seatedRide";
import { waterGlide } from "../../internal/vehicle-riding/waterGlide";

/** Riding and gliding actions on authored carrier and runner motion. */
export namespace AutoMovieMotionHumanVehicleRiding {
  /**
   * Mount or dismount an independently placed bicycle that stands still.
   *
   * Mounting starts on the ground past the race line and publishes
   * `mountLinePlant`. Dismounting starts seated on the bicycle, lands short of
   * the line and publishes `dismountLinePlant`.
   *
   * @param context The rider, bicycle and the permitted side of the race line.
   * @returns The prepared body, bicycle contacts and ground-contact cue.
   * @mechanics delegated
   */
  export function bikeTransfer(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBikeTransfer>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return context.params.mode === "mount"
      ? bicycleMount(context)
      : bicycleDismount(context);
  }

  /** Timed travel on two worn skate runners. */
  export interface IRollerSkate extends Omit<
    IAutoMovieMotionHumanBase.IGlideTravel,
    "start" | "end" | "strokes"
  > {
    /**
     * Positive seconds for the left push and return.
     *
     * @exclusiveMinimum 0
     */
    leftPush: number;

    /**
     * Positive seconds for the right push and return.
     *
     * @exclusiveMinimum 0
     */
    rightPush: number;

    /**
     * Positive seconds to coast after the two pushes.
     *
     * @exclusiveMinimum 0
     */
    coast: number;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** The supported feet, live pull, and two hand contacts for a water glide. */
  export interface IWaterGlide {
    /**
     * Positive seconds of glide after the hands reach the control.
     *
     * @exclusiveMinimum 0
     */
    duration: number;

    /**
     * Positive seconds to reach the boom, bar or handle.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The deck or ski sites that bear the two feet. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** A distinct material grip site for each hand on the control. */
    grips: IAutoMovieMotionHumanBase.IFeet;

    /**
     * The sail, kite or boat load already borne by the equipment at entry.
     * The deck stance responds to it over the entire glide, including approach.
     */
    pull: IAutoMovieMotionHumanBase.IGlidePull;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** A seated entry on a moving carrier. */
  export interface ISeatRide extends Pick<
    IAutoMovieMotionHumanBase.IRide,
    "site" | "share" | "attitude"
  > {
    /**
     * Positive seconds carried after any grip approach.
     *
     * @exclusiveMinimum 0
     */
    duration: number;
  }

  /** A seated unicyclist carried by a saddle and two moving pedal sites. */
  export interface IUnicycle extends ISeatRide {
    /** The pedal sites, following the authored crank on its wheel. */
    pedals: IAutoMovieMotionHumanBase.IFeet;
  }

  /** A one-handed ride on a mechanical bull. */
  export interface IMechanicalBull extends ISeatRide {
    /**
     * Positive seconds to reach the handle.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The bull's handle. */
    handle: IAutoMovieMotionFrameTargetSite;

    /** The hand on the handle. The other remains free. */
    hand: AutoMovieHumanSide;
  }

  /** A seated rider with feet on rests and both hands on the bars. */
  export interface IHandlebarRide extends Omit<
    ISeatRide,
    "share" | "attitude"
  > {
    /**
     * Positive seconds to reach the bar grips.
     *
     * @exclusiveMinimum 0
     */
    approach: number;

    /** The two peg sites fixed to the motorcycle seat's prop, or live scooter rests. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The separate live left and right bar grips. */
    grips: IAutoMovieMotionHumanBase.IFeet;
  }

  /**
   * Push left, push right, then coast or brake on two worn roller skates.
   *
   * Enter standing on both runners. Supply their worn sites, a route in
   * world metres and a speed cap. The base follows the route and banks
   * into bends using the shared glide command.
   *
   * @mechanics delegated
   */
  export function rollerSkate(
    context: IAutoMovieMotionHumanActionContext<IRollerSkate>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { leftPush, rightPush, coast, crouch, ...route }: IRollerSkate =
      context.params;
    return CARRIED_GLIDE(context, {
      timing: {
        phases: [
          { name: "leftPush", length: leftPush, fixed: true },
          { name: "rightPush", length: rightPush, fixed: true },
          { name: "coast", length: coast, fixed: true },
        ],
      },
      operands: [
        {
          type: "glide",
          props: {
            on: {
              type: "runner",
              ...route,
              start: "start",
              end: "end",
              strokes: [
                { side: "left", start: "leftPush", end: "rightPush" },
                { side: "right", start: "rightPush", end: "coast" },
              ],
            },
            crouch,
          },
        },
      ],
      groups: [[]],
      decisive: "leftPush",
    });
  }

  /**
   * Carry a seated unicyclist on its saddle, with both balls of the feet on
   * the live pedals. The cycle and its balance come from the authored carrier.
   *
   * @returns The prepared rider or the entry, duration or pedal findings.
   * @mechanics delegated
   */
  export function unicycle(
    context: IAutoMovieMotionHumanActionContext<IUnicycle>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { duration, pedals, ...seat }: IUnicycle = context.params;
    return CARRIED_RIDE(context, {
      timing: { phases: [{ name: "pedal", length: duration, fixed: true }] },
      operands: [{ type: "ride", props: { ...seat, posture: "seat" } }],
      groups: [
        (["left", "right"] as const).map((side) => ({
          type: "footPlant",
          props: {
            side,
            target: pedals[side],
            point: "ball",
            start: "start",
            end: "end",
            track: "live",
            fall: 0,
          },
        })),
      ],
      decisive: "pedal",
    });
  }

  /**
   * Follow a sailboard's deck sites while taking the boom in both hands.
   * The deck stance responds to the sail's supplied pull.
   *
   * @mechanics delegated
   */
  export function windsurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return waterGlide(context, "boomHeld");
  }

  /**
   * Follow a kiteboard's deck sites while taking the kite bar in both hands.
   * The deck stance responds to the kite's supplied pull.
   *
   * @mechanics delegated
   */
  export function kitesurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return waterGlide(context, "barHeld");
  }

  /**
   * Follow two ski sites while taking the tow handle in both hands. The
   * deck stance responds to the boat's supplied pull.
   *
   * @mechanics delegated
   */
  export function waterSki(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return waterGlide(context, "towHeld");
  }

  /**
   * Ride a moving elephant astride, with the seat and both thighs carried at
   * the declared site. Enter in the supported pose that will ride the animal.
   *
   * @returns The prepared rider or the entry, duration or saddle findings.
   * @mechanics delegated
   */
  export function rideElephant(
    context: IAutoMovieMotionHumanActionContext<ISeatRide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { duration, ...seat }: ISeatRide = context.params;
    return CARRIED_RIDE(context, {
      timing: { phases: [{ name: "riding", length: duration, fixed: true }] },
      operands: [{ type: "ride", props: { ...seat, posture: "astride" } }],
      groups: [[]],
      decisive: "riding",
    });
  }

  /**
   * Ride a mechanical bull astride with a single hand on the live handle.
   * The entry pose rides the translated and tilted saddle. The optional
   * attitude share controls how much the rider counter-tilts.
   *
   * @mechanics delegated
   */
  export function rideMechanicalBull(
    context: IAutoMovieMotionHumanActionContext<IMechanicalBull>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { duration, approach, handle, hand, ...seat }: IMechanicalBull =
      context.params;
    return CARRIED_RIDE(context, {
      timing: {
        phases: [
          { name: "approach", length: approach, fixed: true },
          { name: "handleHeld", length: duration, fixed: true },
        ],
      },
      operands: [{ type: "ride", props: { ...seat, posture: "astride" } }],
      groups: [
        [
          {
            type: "gripOn",
            beneath: true,
            props: {
              target: handle,
              side: hand,
              time: "handleHeld",
              take: false,
            },
          },
        ],
      ],
      decisive: "handleHeld",
    });
  }

  /**
   * Carry the astride entry with soles already on the seat's rigid pegs.
   * Reach its moving bar grips. The carrier includes cornering lean, as in Jolt's
   * MotorcycleController (MIT, 7f019b736a52c6ab2585583d588308cd50615292).
   *
   * @mechanics delegated
   */
  export function rideMotorcycle(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handlebarRide(context, "astride");
  }

  /**
   * Ride a seated scooter with both soles on its floorboard and the hands on
   * its moving bar grips. The rider follows the scooter's authored lean.
   *
   * @mechanics delegated
   */
  export function rideScooter(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handlebarRide(context, "seat");
  }

  /**
   * Ride a car, a bicycle or a horse seated on it.
   *
   * Enter seated on the support, as `sit` on its seat leaves the body. The
   * seat carries the body for `duration` seconds; named feet stay on their
   * pedals or stirrups and named hands take their grips or reins by 0.6 s.
   * `rising` posts to a trot. The head, hands, arms and the trunk's turn are
   * yielded, so looking, waving, steering and aiming from the saddle play
   * over the ride, and any action may cut into it with an inertialized blend.
   *
   * @param context The seated occurrence and the support, feet and hands.
   * @returns The prepared ride, one `riding` span, or the support findings with
   *   any usable part of the ride already prepared.
   * @mechanics delegated
   */
  export function rideSeated(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return seatedRide(context);
  }
}
