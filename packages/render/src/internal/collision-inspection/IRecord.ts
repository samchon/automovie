import type { ICollisionSourceCord } from "./ICollisionSourceCord";
import type { ICollisionSourceInstances } from "./ICollisionSourceInstances";

/**
 * This module's own tagged record on a drawn object.
 */
export type IRecord = ICollisionSourceInstances | ICollisionSourceCord;
