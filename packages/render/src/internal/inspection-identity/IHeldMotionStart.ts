import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";

/**
 * The first instant of a motion check, kept for the next drawn second whose check
 * begins at the same instant.
 *
 * A viewer draws more often than the film has frames, so several of its seconds share
 * the preceding film frame. Only the motion poses and the completeness of the
 * collection are read from a kept instant. Its surfaces belong to a placement that is gone.
 */
export interface IHeldMotionStart {
  readonly instant: ICollisionMotionInstant;
  /** The drawn second of the latest check that used the instant. */
  readonly to: number;
  /** The part identities of each layer at the drawn second that the instant was read for. */
  readonly parts: ReadonlyMap<string, readonly string[]>;
  /** Work left before and after the instant was placed and read. */
  readonly before: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  /** See `before`. */
  readonly after: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
}
