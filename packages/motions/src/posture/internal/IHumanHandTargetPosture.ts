import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The alternatives of `PostureItem`'s site.
 */
type PostureItem = "pitch" | "roll";

/*
 * The alternatives of `Posture`'s site.
 */
type Posture = "root" | "yaw";

/*
 * Root and clinical heading information used by the existing bend owners.
 */
type IPosture = Pick<IAutoMovieMotionHumanPosture, Posture> &
  Partial<Pick<IAutoMovieMotionHumanPosture, PostureItem>>;

export type { IPosture as IHumanHandTargetPosture };
