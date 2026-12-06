import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { HumanPostureAt } from "./HumanPostureAt";

/** Read a world frame at a film second and an optional live posture. */
export type HumanFrameAt = (
  film: number,
  input?: HumanPostureAt,
) => IAutoMovieRigidTransform;
