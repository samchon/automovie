import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRide,
} from "@automovie/interface";

import type { IAnkleRidePedalFootTurn } from "../../bicycle-transfers/IAnkleRidePedalFootTurn";
import type { IPlaceRideFeetRidePedal } from "./IPlaceRideFeetRidePedal";

/**
 * What `reach` reads of a ride: its pedals, how far each turned ankle lies
 * from its hip at a ride second as the seat carries them (cheap, for the
 * search), and the posture the ride samples (exact, for the verdict).
 */
export interface IPlaceRideFeetReach {
  /**
   * The ride's context.
   */
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRide.IParams>;

  /**
   * Feet resting on a moving part.
   */
  pedals: readonly IPlaceRideFeetRidePedal[];

  /**
   * Each pedal foot's turn at a ride second, in the order of `pedals`, with
   * its ankle's distance from the hip and the straight leg's shortfall.
   */
  turns(t: number): readonly IAnkleRidePedalFootTurn[];

  /**
   * The posture the ride samples at a ride second.
   */
  posture(t: number): IAutoMovieMotionHumanPosture;
}
