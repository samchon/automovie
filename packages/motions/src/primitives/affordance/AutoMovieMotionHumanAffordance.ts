import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanTravelLeaf,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanDoorOpening } from "../../internal/affordance/prepareHumanDoorOpening";
import { prepareHumanOperation } from "../../internal/affordance/prepareHumanOperation";

/** Action templates that work an object's affordances. */
export namespace AutoMovieMotionHumanAffordance {
  /**
   * Take an articulated door's handle and go with it while the leaf swings.
   *
   * The door's own motion swings the leaf. The performer leans or steps when
   * the arm alone would lose the handle. The hand closes at `held` and keeps the
   * handle to the end.
   *
   * @param context The performer, door, handle and length of the hold.
   * @returns The prepared action, or findings on the door, handle or reach.
   */
  export function openDoor(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTravelLeaf.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanDoorOpening(context);
  }

  /**
   * Work a mechanism with one hand, then return.
   *
   * The hand is on the part at `ready`, moves it from `strokeStart` to
   * `strokeEnd` and leaves at `relax`. A part the prop articulates keeps its
   * final travel. A loaded hinge takes as long as the hand's force needs. An
   * `insert` slides the held prop's tip along the socket's axis instead.
   *
   * @param context The performer, mechanism, hand and optional balance request.
   * @returns The prepared action, or findings on its mechanism, reach or force.
   */
  export function operate(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanOperate.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareHumanOperation(context);
  }
}
