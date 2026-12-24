import type { IAutoMovieRenderBody } from "../mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyMotion } from "../mesh/IAutoMovieRenderBodyMotion";

/**
 * One period of a compiled motion that the members of a crowd repeat, whatever body
 * moves and by whatever means.
 *
 * The interval of the motion is the period, and what the root travels in it is the
 * way that a member goes in one repetition. The way is taken out, because the crowd
 * places its members. The body has to move ahead as its model faces at rest.
 *
 * With `once` the interval is played one time, by all members together, and its
 * last pose stays. What the root travels then stays in the pose, so each member
 * goes that way from its own place.
 */
export interface IAutoMovieRenderFormationMotion extends IAutoMovieRenderBodyMotion {
  /** The name that a cue of the crowd selects it by. */
  readonly name: string;

  /** The body of the motion that the model of the crowd shows. */
  readonly shown: IAutoMovieRenderBody;

  /** Whether it is played once and then holds its last pose. Omitted, it repeats. */
  readonly once?: boolean;

  /**
   * Even samples of the interval that are baked, at least 1, and 2 with `once`,
   * whose first and last are the poses at both ends. A quick motion needs more.
   * Omitted, the number of the whole bake.
   */
  readonly samples?: number;
}
