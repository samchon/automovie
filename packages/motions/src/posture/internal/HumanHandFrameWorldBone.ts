import type { IAutoMovieResolvedBone } from "@automovie/interface";

import type { HumanWorldFrameKey } from "./HumanWorldFrameKey";

/*
 * The two current world transform values used by hand-surface seating.
 */
type WorldBone = Pick<IAutoMovieResolvedBone, HumanWorldFrameKey>;

export type { WorldBone as HumanHandFrameWorldBone };
