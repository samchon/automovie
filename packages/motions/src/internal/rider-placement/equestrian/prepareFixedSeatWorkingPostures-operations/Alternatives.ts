import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import type { Feedback } from "./Feedback";

export type Alternatives = Generator<IAutoMovieMotionHumanPosture, void, Feedback>;
