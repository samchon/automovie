import type { ICollisionSourceCapsules } from "./ICollisionSourceCapsules";
import type { ICollisionSourceInstances } from "./ICollisionSourceInstances";
import type { ICollisionSourceIntangible } from "./ICollisionSourceIntangible";

/**
 * This module's own tagged record on a drawn object.
 */
export type IRecord =
  | ICollisionSourceInstances
  | ICollisionSourceCapsules
  | ICollisionSourceIntangible;
