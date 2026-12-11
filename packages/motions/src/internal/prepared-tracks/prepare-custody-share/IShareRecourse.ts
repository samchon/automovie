import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IShareBinding } from "./IShareBinding";
import type { IShareHands } from "./IShareHands";
import type { HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

export interface IShareRecourse {
  context: IAutoMovieMotionHumanActionContext;
  props: IAutoMovieMotionHumanCustody.IShare<string>;
  setup: IShareHands;
  bindings: readonly IShareBinding[];
  hands: (at: IShareHands["at"]) => readonly IAutoMovieMotionHumanPreparedPart[];
  prepareKeys: (
    at: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IShareHands["at"];
  error: HumanMotionAbort;
}
