import { EQUINE_GAIT_REFERENCE } from "./EQUINE_GAIT_REFERENCE";

/**
 * The Froude scale that brings the gaited horses' speeds and times to the
 * table's reference height, as `IAutoMovieGaitTable.reference` defines it.
 *
 * The measured horses' heights are not reported. The middle of these breeds'
 * usual 1.42 to 1.63 m, 1.52 m, stands for them: provisional.
 */
export const EQUINE_GAIT_GAITED_SCALE: number = Math.sqrt(
  1.52 / EQUINE_GAIT_REFERENCE,
);
