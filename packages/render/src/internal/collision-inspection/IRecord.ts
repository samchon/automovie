import type { ICollisionSourceInstances } from "./ICollisionSourceInstances";
import type { ICollisionSourceCord } from "./ICollisionSourceCord";

/**
 * This module's own tagged record on a drawn object.
 */
export type IRecord = ICollisionSourceInstances | ICollisionSourceCord;
