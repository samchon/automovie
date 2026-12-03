import type { IAutoMovieMotionHumanPropReader } from "@automovie/interface";

export interface IHumanPerformancePropSnapshot
  extends IAutoMovieMotionHumanPropReader.ISnapshot {
  external: boolean;
  traveled: boolean;
  travel: Readonly<Record<string, number>> | undefined;
}
