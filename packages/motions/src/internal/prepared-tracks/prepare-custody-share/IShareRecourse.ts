import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IShareHands } from "./IShareHands";
import type { IShareBinding } from "./IShareBinding";

export interface IShareRecourse {
  context: IAutoMovieMotionHumanActionContext;
  props: IAutoMovieMotionHumanCustody.IShare<string>;
  setup: IShareHands;
  bindings: readonly IShareBinding[];
  hands: (at: IShareHands["at"]) => readonly IAutoMovieMotionHumanPreparedPart[];
  prepareKeys: (
    at: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IShareHands["at"];
  error: AutoMovieMotionHumanRefusal;
}
