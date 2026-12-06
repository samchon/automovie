import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IToolPlaybackWork } from "./IToolPlaybackWork";

/**
 * The record of `IPrepareToolPlaybackProps`'s site.
 */
export type IPrepareToolPlaybackProps<
  Plan extends IAutoMovieMotionHumanActionPlan = IAutoMovieMotionHumanActionPlan,
> = {
  plan: Plan;
  body: IAutoMovieMotionHumanBody;
  side: AutoMovieHumanSide;
  entry: IAutoMovieMotionHumanPosture;
  base: IAutoMovieMotionHumanActionPlan.Read;
  clock: IAutoMovieMotionClock;
  fingers: IAutoMovieMotionHumanPosture["joints"];
  ready: number;
  recover: number;
  target: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanArmTarget.ITarget;
  compose: (
    target: IAutoMovieMotionHumanArmTarget.Frame,
  ) => IAutoMovieMotionHumanActionPlan;
  finish: (
    posture: IAutoMovieMotionHumanActionPlan.Read,
    channels?: readonly AutoMovieMotionHumanChannel[],
  ) => IAutoMovieMotionHumanActionPlan.Read;
  work?: IToolPlaybackWork;
};
