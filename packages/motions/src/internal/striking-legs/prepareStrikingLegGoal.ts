import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Place the ankle and world knee hint, using the foot-local bearing offset
 * only while planted.
 */
export function prepareStrikingLegGoal(
  point: IAutoMovieVector3,
  hint: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  planted: boolean,
  contact: IAutoMovieVector3 | undefined,
): IAutoMovieHumanLimbGoal {
  return {
    point,
    bend: hint,
    rotation,
    ...(planted ? { planted: true, contact } : {}),
  };
}
