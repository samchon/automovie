import type { IAutoMovieTransform } from "@automovie/interface";

/**
 * The one shared mutable identity TRS used by the existing building and scene fixtures.
 */
export const renderFixtureIdentity: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};
