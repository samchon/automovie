import type { IAutoMovieRenderBody } from "../mesh/IAutoMovieRenderBody";
import type { IAutoMovieRenderBodyMotion } from "../mesh/IAutoMovieRenderBodyMotion";

/**
 * One period of a compiled motion that the members of a crowd repeat, whatever body
 * moves and by whatever means.
 *
 * The interval of the motion is the period, and what the root travels in it is the
 * way that a member goes in one repetition. The way is taken out, because the crowd
 * places its members. The body has to move ahead as its model faces at rest.
 */
export interface IAutoMovieRenderFormationMotion extends IAutoMovieRenderBodyMotion {
  /** The name that a cue of the crowd selects it by. */
  readonly name: string;

  /** The body of the motion that the model of the crowd shows. */
  readonly shown: IAutoMovieRenderBody;
}
