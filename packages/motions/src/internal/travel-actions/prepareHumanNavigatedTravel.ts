import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanNavigation,
} from "../../authoring/AutoMovieMotionHumanNavigation";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { prepareHumanTravelAction } from "./prepareHumanTravelAction";

/** Query the prepared floor mesh and walk its one continuous route. */
export function prepareHumanNavigatedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.INavigate>,
): IAutoMovieMotionHumanPrepared {
  const { mesh, from, to, ...window }: AutoMovieMotionHumanLocomotion.INavigate = context.params;
  const path: AutoMovieMotionHumanLocomotion.ITravel["path"] = AutoMovieMotionHumanNavigation.walkPath(
    {
      mesh,
      from,
      to,
    },
  );
  return prepareHumanTravelAction({
    ...context,
    params: { ...window, mode: "walk", path },
  });
}
