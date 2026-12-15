import { AutoMovieCoreRigidCarrierSample } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPlaceRideFeetRidePedal } from "../IPlaceRideFeetRidePedal";
import type { ILeg } from "./ILeg";

/**
 * A pedal with the reader of how far its part strayed and the reader of its
 * ankle.
 */
export interface IPedalRide {
  pedal: IPlaceRideFeetRidePedal;
  leg: ILeg;
  ball: IAutoMovieVector3;
  strayed: (
    film: number,
    now: IAutoMovieRigidTransform,
    sample?: AutoMovieCoreRigidCarrierSample.IRead,
    state?: () => Readonly<Record<string, number>>,
  ) => IAutoMovieVector3;
  ankled: (
    goal: IAutoMovieHumanLimbGoal,
    hip: IAutoMovieVector3,
    level: IAutoMovieQuaternion,
  ) => IAutoMovieHumanLimbGoal;
}
