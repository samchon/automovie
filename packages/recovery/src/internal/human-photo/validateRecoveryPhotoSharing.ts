import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import type { IRecoveryPhotoSharing } from "./IRecoveryPhotoSharing";
import type { IRecoveryPhotoSharingSpec } from "./IRecoveryPhotoSharingSpec";

/**
 * Admit how the unknowns of a fit are shared between subjects, frames and
 * views, and number the blocks.
 *
 * Every arrangement is legal in which an axis is either shared by all or
 * separate for each. Whether the observations can settle it is a question for
 * the fit: a shape of its own in each view, for example, is possible but seldom
 * determined.
 */
export function validateRecoveryPhotoSharing(
  spec: IRecoveryPhotoSharingSpec,
): IAutoMovieResult<IRecoveryPhotoSharing, IAutoMovieRecoveryError.IAdmission, null> {
  const errors: IAutoMovieRecoveryError.IAdmission[] = [];
  const axes: readonly ["persons", "frames", "views"] = [
    "persons",
    "frames",
    "views",
  ];
  for (const axis of axes)
    if (!Number.isSafeInteger(spec[axis]) || spec[axis] < 1)
      errors.push(...refuseRecoveryAdmission(
        `$input.${axis}`,
        spec[axis],
        "A positive whole number.",
        `The number of ${axis} is not a positive whole number.`,
        `Count the ${axis} that the observations cover.`,
      ).errors);
  if (errors.length > 0) return { success: false, value: null, errors };
  const counts: Record<string, number> = {};
  for (const [kind, shape] of Object.entries(spec.blocks)) {
    axes.forEach((axis: (typeof axes)[number], at: number): void => {
      if (shape[at] !== 1 && shape[at] !== spec[axis])
        errors.push(...refuseRecoveryAdmission(
          `$input.blocks.${kind}[${at}]`,
          shape[at],
          spec[axis] === 1 ? "1." : `1 or ${spec[axis]}.`,
          `The blocks of ${kind} are neither shared by all ${axis} nor separate for each.`,
          `Use 1 to share a block between all ${axis}, or ${spec[axis]} for one each.`,
        ).errors);
    });
    counts[kind] = shape[0] * shape[1] * shape[2];
  }
  return errors.length > 0
    ? { success: false, value: null, errors }
    : {
        success: true,
        value: {
          counts,
          blockOf(
            kind: string,
            person: number,
            frame: number,
            view: number,
          ): number {
            const shape: readonly [number, number, number] | undefined = spec.blocks[kind];
            if (shape === undefined)
              throw new RangeError(`No unknown blocks are named "${kind}".`);
            return (
              ((shape[0] === 1 ? 0 : person) * shape[1] + (shape[1] === 1 ? 0 : frame)) * shape[2] +
              (shape[2] === 1 ? 0 : view)
            );
          },
        },
      };
}
