import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { KeyPropsContext } from "./KeyPropsContext";

/**
 * The record of `IKeyProps`'s site.
 */
export type IKeyProps = {
  context: Pick<IAutoMovieMotionHumanActionContext, KeyPropsContext>;
  held: IAutoMovieMotionHumanPropReader;
  world: IAutoMovieRigidTransform;
  tip: IAutoMovieAffordance;
  at: AutoMovieHumanoidRegion;
  site: IAutoMovieVector3;

  side: AutoMovieHumanSide;
  round?: boolean;
  clear?: (wrist: IAutoMovieMotionHumanHand.IWrist) => number;
};
