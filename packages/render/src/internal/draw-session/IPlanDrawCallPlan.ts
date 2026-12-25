import type {
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
} from "@automovie/interface";

export interface IPlanDrawCallPlan {
  subject: Pick<IAutoMovieCaptureSubject, "width" | "height" | "labelFont">;
  times: readonly Pick<IAutoMovieCaptureTime, "seconds">[];
  layout: Pick<IAutoMovieCaptureLayout, "cell">;
}
