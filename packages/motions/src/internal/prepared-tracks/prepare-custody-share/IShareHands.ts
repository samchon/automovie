import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import type { IShareApproach } from "./IShareApproach";
import type { IShareHolder } from "./IShareHolder";
import type { IShareFitKey } from "./IShareFitKey";

export interface IShareHands {
  model: IAutoMovieMotionHumanPropReader;
  course: IAutoMovieMotionHumanPreparedProp;
  input: IAutoMovieMotionHumanPreparedInput;
  at: (time: number) => IShareFitKey;
  local: readonly IShareHolder[];
  approach?: IShareApproach;
}
