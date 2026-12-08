import type {
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";

import { prepareHumanCustodyDemands } from "../prop-custody/prepareHumanCustodyDemands";
import { admitPutDown } from "./admitPutDown";

/** Bind admitted placement to the earlier grasp demand for its held prop. */
export function bindPutDownPlaying(
  params: IAutoMovieMotionHumanPutDown.IParams,
  template: IAutoMovieMotionHumanTemplate<IAutoMovieMotionHumanPutDown.IParams>,
): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanPutDown.IParams> {
  const placement = admitPutDown(params);
  return {
    name: "putDown",
    template,
    params,
    demands: [
      {
        prop: params.prop,
        // An unnamed hand is the performer's dominant one, which the demand's
        // reader resolves.
        ...(params.hand === undefined ? {} : { side: params.hand }),
        prepare: (context) => prepareHumanCustodyDemands(context, placement),
      },
    ],
  };
}
