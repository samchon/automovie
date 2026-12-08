import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

export type Heading = Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll">;
