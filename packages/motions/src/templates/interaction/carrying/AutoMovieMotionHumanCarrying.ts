import type {
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCarry,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanCarryTurn } from "../../../internal/carrying/prepareHumanCarryTurn";
import { prepareHumanCarryWalk } from "../../../internal/carrying/prepareHumanCarryWalk";
import { prepareHumanHangingCarry } from "../../../internal/carrying/prepareHumanHangingCarry";
import { prepareHumanLoadedWalk } from "../../../internal/carrying/prepareHumanLoadedWalk";
import { prepareHumanTabletopMove } from "../../../internal/carrying/prepareHumanTabletopMove";
import type { AutoMovieMotionHumanLocomotion } from "../../locomotion/walking/AutoMovieMotionHumanLocomotion";

/**
 * Moving a rigid prop that both hands already hold, or a load that hangs from
 * either hand.
 */
export namespace AutoMovieMotionHumanCarrying {
  /** A rigid prop already held by its two sites on a level work surface. */
  export interface ITabletop extends Pick<
    IParams,
    "prop" | "leftSite" | "rightSite"
  > {
    /** Fixed seconds from the displayed pose to the destination. */
    seconds: number;
  }

  /** Horizontal destination of the prop origin in world metres. */
  export interface ISlide extends ITabletop {
    to: Pick<IAutoMovieVector3, "x" | "z">;
  }

  /** World height of the prop origin at the end of a vertical move, in metres. */
  export interface IVertical extends ITabletop {
    height: number;
  }

  /**
   * Slide a held object over its surface, at the height and attitude it has on
   * entry. Both hands keep it at `arrive`.
   *
   * @param context The prop, its two sites, the destination and the seconds.
   * @returns The prepared move or its findings.
   * @mechanics delegated
   */
  export function slideOnSurface(
    context: IAutoMovieMotionHumanActionContext<ISlide>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { prop, to }: ISlide = context.params;
    const mark: IAutoMovieMotionFrameTarget = at({ x: to.x, y: 0, z: to.z });
    return prepareHumanTabletopMove(
      context,
      {
        type: "proportional",
        of: { type: "root", entity: prop },
        x: { from: mark },
        z: { from: mark },
      },
      false,
    );
  }

  /**
   * Raise a held prop straight up to a height. Both hands keep it at `arrive`.
   *
   * @param context The prop, its two sites, the height and the seconds.
   * @returns The prepared lift or its findings.
   * @mechanics delegated
   */
  export function liftTwoHand(
    context: IAutoMovieMotionHumanActionContext<IVertical>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanTabletopMove(context, atHeight(context.params), false);
  }

  /**
   * Lower a held prop straight down to a height. Both hands let it go at `arrive`.
   *
   * Give the height of the origin that puts the prop's bottom on the support.
   *
   * @param context The prop, its two sites, the height and the seconds.
   * @returns The prepared set-down or its findings.
   * @mechanics delegated
   */
  export function setDownTwoHand(
    context: IAutoMovieMotionHumanActionContext<IVertical>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanTabletopMove(context, atHeight(context.params), true);
  }

  /** The ground destination and the load's separate world-space arrival. */
  export interface IParams {
    /** The prop's attitude follows its keys for a box or stays level for a tray. */
    type: "box" | "tray";

    /** Subject of the free rigid prop with grip colliders, held at the entry. */
    prop: string;

    /** The prop's site already gripped by the left hand. */
    leftSite: string;

    /** The prop's site already gripped by the right hand. */
    rightSite: string;

    /** The walk's final floor point, in world metres. */
    to: IAutoMovieVector3;

    /** The prop's final world pose, with its position in metres. */
    arrival: IAutoMovieRigidTransform;

    /** A walking pace or speed in m/s. The gait's comfortable pace by default. */
    speed?: IAutoMovieMotionHumanStep.IMeasureLocomote["speed"];
  }

  /** The load and route left open by a rigid carry row. */
  export type IRigidRow = Omit<IParams, "type">;

  /** The held prop, its two gripped sites and the turn's heading and window. */
  export interface ITurn
    extends
      Pick<IParams, "prop" | "leftSite" | "rightSite">,
      Omit<AutoMovieMotionHumanLocomotion.ITurnInPlace, "wait"> {}

  /**
   * The loads hanging from one hand or both, and the carry's seconds. An arm
   * without a load is left to the act beneath.
   */
  export type IHang = IHangTime &
    (
      | {
          /** The prop the left hand holds. */
          left: string;

          /** The prop the right hand holds. */
          right?: string;
        }
      | {
          /** The prop the left hand holds. */
          left?: string;

          /** The prop the right hand holds. */
          right: string;
        }
    );

  /** How long loads hang. */
  export interface IHangTime {
    /**
     * Seconds the carry lasts, longer than the arms take to let the loads
     * down. No measured length of a carry backs a default.
     */
    duration: number;
  }

  /**
   * Carry loads that hang from straight arms, such as a bag or a bucket.
   *
   * Enter with each prop held in its hand, and play it over a walk
   * (`AutoMovieMotionHumanChain.over`) or over a stand. The loads come down
   * together, hang beside the thighs from `settled`, the decisive event, and stay
   * in the hands after the action. Another action may take the arms at any time.
   *
   * @param context The held props and the carry's seconds.
   * @returns The prepared carry or its findings.
   * @mechanics delegated
   */
  export function carryHang(
    context: IAutoMovieMotionHumanActionContext<IHang>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanHangingCarry(context);
  }

  /**
   * Turn in place with a prop in both hands.
   *
   * The feet step round to `facing` while the prop keeps its place before the
   * body. The turn settles at `arrive`, the decisive event, and the stance holds
   * `hold` more seconds. A cut to `stand` from `arrive` keeps the grips.
   *
   * @param context The prop, its two sites, the heading and the seconds.
   * @returns The prepared turn or its findings.
   * @mechanics delegated
   */
  export function turn(
    context: IAutoMovieMotionHumanActionContext<ITurn>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCarryTurn(context);
  }

  /**
   * Walk with a rigid box whose attitude follows its arrival pose.
   *
   * @param context The prop, its two sites, the walk's end and the arrival pose.
   * @returns The prepared walk of {@link carry} or its findings.
   * @mechanics delegated
   */
  export function carryBox(
    context: IAutoMovieMotionHumanActionContext<IRigidRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCarryWalk(context, "box");
  }

  /**
   * Walk with a tray that stays level.
   *
   * @param context The prop, its two sites, the walk's end and the arrival pose.
   * @returns The prepared walk of {@link carry} or its findings.
   * @mechanics delegated
   */
  export function carryTray(
    context: IAutoMovieMotionHumanActionContext<IRigidRow>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCarryWalk(context, "tray");
  }

  /**
   * Walk with a box or a level tray in both hands.
   *
   * Enter standing, with each hand on its site. The prop reaches its arrival pose
   * as the last foot lands at `arrive`, the decisive event, and both grips stay.
   * A cut to `stand` from `arrive` keeps them.
   *
   * @param context The prop, its two sites, the walk's end and the arrival pose.
   * @returns The prepared walk or its findings.
   * @mechanics delegated
   */
  export function carry(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanCarryWalk(context, context.params.type);
  }

  /**
   * Walk to a floor point with a bag in one hand, a box before the body, a child
   * on the hip or a pushed cart.
   *
   * Enter with the hands on the load, which they keep after the walk. It is where
   * it is carried at `held`. The trunk leans against a held load and into a push,
   * and a held load slows the walk as Middleton et al. 2022 measured. A cut to
   * `stand`, `putDown` or `handOver` may begin at `lastFootfall`.
   *
   * @param context The load, its hold and mass, the walk's end and its pace.
   * @returns The prepared walk or its findings.
   * @mechanics delegated
   */
  export function walkWithLoad(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarry.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanLoadedWalk(context);
  }

  /** The prop raised or lowered to a height, without any other change. */
  function atHeight({ prop, height }: IVertical): IAutoMovieMotionFrameTarget {
    return {
      type: "proportional",
      of: { type: "root", entity: prop },
      y: { from: at({ x: 0, y: height, z: 0 }) },
    };
  }

  function at(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
    return {
      type: "world",
      transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  }
}
