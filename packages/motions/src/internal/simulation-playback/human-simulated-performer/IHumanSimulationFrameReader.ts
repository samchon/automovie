import type { IAutoMoviePhysicalSegmentState } from "@automovie/interface";

/** Read a baked performer?s segment states at window-local seconds. */
export type IHumanSimulationFrameReader = (t: number) => Record<string, IAutoMoviePhysicalSegmentState>;
