import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IFixtureShape } from "./IFixtureShape";

/**
 * A named fixture placed at the action's start.
 */
export interface IFixture {
  /**
   * Its subject.
   */
  subject: string;

  /**
   * Its world frame.
   */
  pose: IAutoMovieRigidTransform;

  /**
   * Its shapes.
   */
  shapes: IFixtureShape[];
}
