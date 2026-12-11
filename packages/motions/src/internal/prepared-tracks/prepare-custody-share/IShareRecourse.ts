import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IShareBinding } from "./IShareBinding";
import type { IShareHands } from "./IShareHands";

export interface IShareRecourse {
  context: IAutoMovieMotionHumanActionContext;
  props: IAutoMovieMotionHumanCustody.IShare<string>;
  setup: IShareHands;
  bindings: readonly IShareBinding[];
  hands: (at: IShareHands["at"]) => IAutoMovieResult<readonly IAutoMovieMotionHumanPreparedPart[], IAutoMovieMotionError, null>;
  prepareKeys: (
    at: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IShareHands["at"];
  initial: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>;
}
