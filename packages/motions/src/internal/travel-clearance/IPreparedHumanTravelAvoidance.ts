import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { IHumanTravelDisplay } from "./IHumanTravelDisplay";

/** Select a physically admitted plan using its displayed clearance. */
export interface IPreparedHumanTravelAvoidance<Params> {
  select<Plan>(
    prepare: (context: IAutoMovieMotionHumanActionContext<Params>) => Plan,
    read: (plan: Plan) => IHumanTravelDisplay,
  ): Plan;
}
