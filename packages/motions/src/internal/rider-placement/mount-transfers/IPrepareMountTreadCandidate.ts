import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareMountTreadAnchor } from "./IPrepareMountTreadAnchor";
import type { Span } from "./Span";

/**
 * One physically supported local ankle placement.
 */
export interface IPrepareMountTreadCandidate {
  /**
   * The anatomical ball on the finite tread, local metres.
   */
  ball: IAutoMovieVector3;

  /**
   * The ankle pose in the same material axes.
   */
  ankle: IAutoMovieRigidTransform;

  /**
   * The ball as carried by the ankle, bone-local metres.
   */
  contact: IAutoMovieVector3;

  /**
   * The corresponding actor and material points of the bearing patch.
   */
  anchor: IPrepareMountTreadAnchor;

  /**
   * Clear lateral interval, or the singleton for a verified placed foot.
   */
  range: Span;
}
