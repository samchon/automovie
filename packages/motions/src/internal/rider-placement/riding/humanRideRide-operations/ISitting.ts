import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { prepareAnkleRidePedalFootTurn } from "../../../bicycle-transfers/prepareAnkleRidePedalFootTurn";
import type { IPlaceRideFeetRidePedal } from "../IPlaceRideFeetRidePedal";
import type { IPedalRide } from "./IPedalRide";

/**
 * A pedal's reader of its stray and its goal in the posture the ride sits in.
 */
export interface ISitting {
  pedal: IPlaceRideFeetRidePedal;
  strayed: IPedalRide["strayed"];
  goal: IAutoMovieHumanLimbGoal;
  turn: ReturnType<typeof prepareAnkleRidePedalFootTurn>;
}
