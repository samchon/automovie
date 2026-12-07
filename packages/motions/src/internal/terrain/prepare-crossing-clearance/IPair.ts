import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFixtureShape } from "./IFixtureShape";

/**
 * One fixture shape against a body collider shape.
 */
export interface IPair {
  /**
   * The fixture's place in the fixtures.
   */
  place: number;

  /**
   * The fixture shape.
   */
  barrier: IFixtureShape;

  /**
   * The signed distance between the two at their poses.
   */
  gap: (
    pose: IAutoMovieRigidTransform,
    fixture: IAutoMovieRigidTransform,
  ) => number;
}
