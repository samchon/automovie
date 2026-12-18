import { EQUINE_GAIT_REFERENCE } from "./EQUINE_GAIT_REFERENCE";
import { EQUINE_GAIT_WARMBLOOD } from "./EQUINE_GAIT_WARMBLOOD";

/**
 * The Froude scale that brings the dressage horses' speeds and times to the
 * table's reference height, as `IAutoMovieGaitTable.reference` defines it.
 *
 * Their heights are not reported, so the warmbloods' stands for them:
 * provisional.
 */
export const EQUINE_GAIT_DRESSAGE_SCALE: number = Math.sqrt(
  EQUINE_GAIT_WARMBLOOD / EQUINE_GAIT_REFERENCE,
);
