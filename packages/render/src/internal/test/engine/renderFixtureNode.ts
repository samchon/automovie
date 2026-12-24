import type { IAutoMovieSceneNode } from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "./IDENTITY_TRANSFORM";

/**
 * One scene node borrowing the fixture's identity transform and supplied model
 * id.
 */
export function renderFixtureNode(
  id: string,
  model: string,
): IAutoMovieSceneNode {
  return {
    id,
    model,
    transform: IDENTITY_TRANSFORM,
    motion: null,
    pose: null,
  };
}
