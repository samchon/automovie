import type { AutoMovieHumanSide, IAutoMovieMotionHumanPosture, IAutoMovieMotionEvent } from "@automovie/interface";

import type { ISwing as IPrepareStepFootworkSwing } from "./ISwing";

export interface IStepFootwork {
  end: number;
  required: readonly number[];
  side: AutoMovieHumanSide;
  read: (t: number) => IAutoMovieMotionHumanPosture;
  axis: "by" | "travel";
  value: number;
  events: readonly IAutoMovieMotionEvent[];
  swings: readonly IPrepareStepFootworkSwing[];
}
