import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanParameters,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryPhotoEstimate,
} from "@automovie/interface";

import { RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS } from "./RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS";

/**
 * Give a body that no photo scales the likeliest height of its owner.
 *
 * Every measure known as a fraction of the height becomes that fraction of the
 * likeliest one, so the proportions of the photos stay. A measure that several
 * photos show takes the mean of its fractions.
 *
 * @returns Null where the photos tell the height or no fraction of it.
 */
export function assumePhotoStature(
  parameters: IAutoMovieHumanParameters,
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement,
  stature: number,
): { parameters: IAutoMovieHumanParameters; fields: AutoMovieRecoveryHumanPhotoField[] } | null {
  if (measurement.anatomy.stature !== undefined) return null;
  const anatomy: IAutoMovieHumanParameters["body"]["anatomy"] = {
    ...parameters.body.anatomy,
    stature,
  };
  const relativeByField: Map<
    AutoMovieRecoveryHumanPhotoField,
    readonly IAutoMovieRecoveryPhotoEstimate.IRatio<AutoMovieRecoveryHumanPhotoField>[]
  > = new Map();
  for (const estimate of measurement.fields) {
    if (estimate.type !== "relative") continue;
    relativeByField.set(estimate.field, estimate.ratios);
  }
  const fields: AutoMovieRecoveryHumanPhotoField[] = [];
  for (const name of RECOVERY_HUMAN_PHOTO_ANATOMY_FIELDS) {
    const field: AutoMovieRecoveryHumanPhotoField =
      name as AutoMovieRecoveryHumanPhotoField;
    const rawRatios = relativeByField.get(field);
    if (rawRatios === undefined) continue;
    const ratios: { readonly view: number; readonly ratio: number }[] = [];
    for (const { view, to, ratio } of rawRatios)
      if (to === "stature") ratios.push({ view, ratio });
    if (ratios.length === 0) continue;
    // Order by view index so multi-view summation is invariant under reordered ratio lists.
    ratios.sort((a, b): number => a.view - b.view);
    let sum: number = 0;
    for (const { ratio } of ratios) sum += ratio;
    anatomy[field] = (stature / ratios.length) * sum;
    fields.push(field);
  }
  return fields.length === 0
    ? null
    : {
        parameters: { ...parameters, body: { ...parameters.body, anatomy } },
        fields,
      };
}
