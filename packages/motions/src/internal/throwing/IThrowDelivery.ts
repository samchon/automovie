import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanSideRule,
  IAutoMovieMotionHumanThrowObjectLever,
} from "@automovie/interface";

import { THROW_STYLES } from "./THROW_STYLES";

/** One styled throw from planted feet. */
export interface IThrowDelivery {
  /** The throwing hand, or what decides it. */
  side: AutoMovieHumanSide | IAutoMovieMotionHumanSideRule;

  /** The thrown prop; what the throwing hand holds when absent. */
  prop?: string;

  /** Where the prop passes. */
  target: IAutoMovieMotionFrameTarget;

  /** The style. */
  style: keyof typeof THROW_STYLES;

  /** Degrees above the horizontal instead of the style's. */
  angle?: number;

  /** How the prop turns in flight. */
  attitude?: IAutoMovieMotionHumanCustody.ILaunch["attitude"];

  /** The held implement whose point the prop leaves from. */
  implement?: IAutoMovieMotionHumanThrowObjectLever.IImplement;
}
