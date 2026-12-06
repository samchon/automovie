import type {
  IAutoMovieCaptureLayout,
  IAutoMovieCaptureSubject,
  IAutoMovieCaptureTime,
} from "@automovie/interface";

export interface IPlanDrawCallPlan {
  subject: Pick<IAutoMovieCaptureSubject, "width" | "height">;
  times: readonly Pick<IAutoMovieCaptureTime, "seconds">[];
  layout: Pick<IAutoMovieCaptureLayout, "cell">;
}
