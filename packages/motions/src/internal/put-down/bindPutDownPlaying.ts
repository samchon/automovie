import type {
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPutDown,
  IAutoMovieMotionHumanTemplate,
} from "@automovie/interface";

import { prepareHumanCustodyDemands } from "../../compose/internal/prepareHumanCustodyDemands";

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
        side: params.hand ?? "right",
        prepare: (context) => prepareHumanCustodyDemands(context, placement),
      },
    ],
  };
}
