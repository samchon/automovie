import type {
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import type { IShareApproach } from "./IShareApproach";
import type { IShareFitKey } from "./IShareFitKey";
import type { IShareHolder } from "./IShareHolder";

export interface IShareHands {
  model: IAutoMovieMotionHumanPropReader;
  course: IAutoMovieMotionHumanPreparedProp;
  input: IAutoMovieMotionHumanPreparedInput;
  at: (time: number) => IShareFitKey;
  local: readonly (IShareHolder & { times: readonly number[] })[];
  approach?: IShareApproach;
}
