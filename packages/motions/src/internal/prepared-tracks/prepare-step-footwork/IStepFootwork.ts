import type {
  AutoMovieHumanSide,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { ISwing as IPrepareStepFootworkSwing } from "./ISwing";

/** One foot's step plan: its swings, required instants and travel axis. */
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
