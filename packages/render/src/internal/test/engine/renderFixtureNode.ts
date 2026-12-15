import type { IAutoMovieScene } from "@automovie/interface";

import { renderFixtureIdentity } from "./renderFixtureIdentity";

/**
 * One scene node borrowing the fixture's identity transform and supplied model
 * id.
 */
export function renderFixtureNode(
  id: string,
  model: string,
): IAutoMovieScene["nodes"][number] {
  return {
    id,
    model,
    transform: renderFixtureIdentity,
    motion: null,
    pose: null,
  };
}
