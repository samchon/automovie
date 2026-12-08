import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { PREPARE_COUPLED_MOUNT_PRECISION } from "./PREPARE_COUPLED_MOUNT_PRECISION";

/**
 * The current polygon rider accepts millimetre-scale surface error.
 */
export function admittedFit(
  fit: IAutoMovieMotionHumanBodyFitTypes.IResult,
  seatBone: AutoMovieHumanoidBone,
  feet: number,
): boolean {
  return (
    fit.feasible ||
    ((fit.exterior?.separation ?? -Infinity) >=
      -PREPARE_COUPLED_MOUNT_PRECISION &&
      fit.exteriorContacts?.length === feet + 1 &&
      fit.exteriorContacts.every(
        ({ bone, separation }) =>
          Math.abs(separation) <=
          (bone === seatBone
            ? PREPARE_COUPLED_MOUNT_PRECISION
            : HUMAN_FOOT_BEARING),
      ))
  );
}
