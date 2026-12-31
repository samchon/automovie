import type { IAutoMovieSceneCollision, IAutoMovieSubjectBox } from "@automovie/interface";

import type { ICollisionPartOwner } from "./ICollisionPartOwner";
import type { ICollisionPartSurface } from "./ICollisionPartSurface";

/**
 * Parts, their drawn surfaces and collection coverage.
 */
export interface ICollectedCollisionParts {
  /**
   * Parts in traversal order.
   */
  readonly parts: IAutoMovieSceneCollision.IPart[];
  /** Outward shape bounds in the same traversal order, before tree padding. */
  readonly placedBoxes?: readonly (IAutoMovieSubjectBox | undefined)[];
  /**
   * Lazy drawn surfaces by part identity.
   */
  readonly surfaces: ReadonlyMap<string, ICollisionPartSurface>;
  /**
   * Why a part has no geometry, by part identity.
   */
  readonly reasons: ReadonlyMap<string, string>;
  /**
   * Whether the posed-vertex allowance prevented bounding an eligible skin.
   */
  readonly boundsDeferred: boolean;
  /**
   * Whether the part allowance prevented collecting an eligible part.
   */
  readonly truncated: boolean;
  /**
   * The parts each part never collides with, by part identity, both ways:
   * the pairs jointed bodies declared
   * (`AutoMovieRenderCollisionSource.bindJointedBody`).
   */
  readonly exclusions: ReadonlyMap<string, ReadonlySet<string>>;
  /**
   * The jointed body each collected part belongs to and its give, by part
   * identity.
   */
  readonly owners: ReadonlyMap<string, ICollisionPartOwner>;
  /**
   * Entity paths of the visible roots of jointed bodies with at least one
   * collected part, in traversal order.
   */
  readonly bodies: readonly string[];
}
