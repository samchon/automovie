import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSalto,
  IAutoMovieResult,
} from "@automovie/interface";

import { aerialCanopyDescent } from "../../../internal/aerial/aerialCanopyDescent";
import { aerialJump } from "../../../internal/aerial/aerialJump";
import { aerialLand } from "../../../internal/aerial/aerialLand";
import { aerialPlatformDive } from "../../../internal/aerial/aerialPlatformDive";
import { aerialSalto } from "../../../internal/aerial/aerialSalto";

/** Actions in the air: jumps, saltos, dives, canopy descents and landings. */
export namespace AutoMovieMotionHumanAerial {
  /** The named posture keys used during a canopy descent. */
  export type CanopyInstant = "start" | "deploy" | "full" | "end";

  /** A free fall and canopy descent from an airborne entry. */
  export interface ICanopyDescent
    extends Omit<
      IAutoMovieMotionHumanFlight.IFall<CanopyInstant>,
      "start" | "open" | "end"
    > {
    /** The height trigger, inflation time and inflated drag area. */
    canopy: IAutoMovieMotionHumanFlight.ICanopy;
  }

  /** A two-foot jump from standing, straight up or to a spot. */
  export interface IJump {
    /**
     * The root's rise above its take-off height, metres; positive.
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * The spot on the landing surface the jump comes down on, read at the
     * start. The root lands over it as it stood over the floor beneath it,
     * and as high above it. Straight up when absent.
     */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the crouch and push before the feet leave; positive.
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 70 when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /**
   * A somersaulting or twisting jump from standing, in place or to a spot
   * (`IAutoMovieMotionHumanSalto.IParams`).
   */
  export type ISalto = IAutoMovieMotionHumanSalto.IParams;

  /** A landing from an airborne entry. */
  export interface ILand {
    /** A fixed fixture and optional site under the landing feet. */
    on?: IAutoMovieMotionHumanFlight.ILand["on"];

    /** The feet that touch; both together when absent. */
    feet?: "both" | AutoMovieHumanSide;

    /**
     * Seconds from touchdown until standing again; positive.
     * @exclusiveMinimum 0
     */
    recover: number;

    /**
     * Knee flexion at the deepest, degrees in [0, 130]; by the speed when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /**
   * Fall free, open a canopy at its height and descend under it.
   *
   * Enter airborne. The action ends as the feet touch, still without a plant.
   * Play {@link land} next.
   *
   * @param context The airborne performer, the canopy and any posture keys.
   * @returns The descent, decisive at `touchdown`, or its findings with the part
   *   of the fall that stands.
   */
  export function canopyDescent(
    context: IAutoMovieMotionHumanActionContext<ICanopyDescent>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return aerialCanopyDescent(context);
  }

  /**
   * Crouch, push off both feet and fly straight up or to a spot.
   *
   * The action ends in the air at `touchdown`. Play {@link land} next.
   *
   * @param context The standing performer, the apex, the push and the spot.
   * @returns The jump, decisive at `takeoff`, or its findings with the part that
   *   stands.
   */
  export function jump(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return aerialJump(context);
  }

  /**
   * Crouch, push off both feet and somersault or twist, in place or to a spot.
   *
   * The body closes into its shape after the feet leave and opens for the
   * landing. The action ends in the air at `touchdown`. Play {@link land} next.
   *
   * @param context The standing performer, the turns, shape, apex, push and
   *   spot.
   * @returns The salto, decisive at `takeoff`, or its findings with the part that
   *   stands.
   */
  export function salto(
    context: IAutoMovieMotionHumanActionContext<ISalto>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return aerialSalto(context);
  }

  /**
   * Push off a platform, dive hands first into the water and stop below its
   * surface.
   *
   * @param context The diver standing on the platform, and the dive.
   * @returns The dive, decisive at `waterEntry`, or its findings with the part
   *   that stands.
   */
  export function dive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return aerialPlatformDive(context);
  }

  /**
   * Absorb a landing from the air and rise to stand.
   *
   * Enter airborne, as {@link jump} and {@link salto} end. The feet stay planted
   * from `touchdown`.
   *
   * @param context The airborne performer, the landing feet and recovery.
   * @returns The landing, decisive at `touchdown` and ending standing, or its
   *   findings.
   */
  export function land(
    context: IAutoMovieMotionHumanActionContext<ILand>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return aerialLand(context);
  }
}
