import type {
  AutoMovieRecoveryHumanPhotoField,
  IAutoMovieHumanParameters,
  IAutoMovieRecoveryHumanPhotoMeasurement,
  IAutoMovieRecoveryPhotoEstimate,
} from "@automovie/interface";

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
  const fields: AutoMovieRecoveryHumanPhotoField[] = [];
  for (const estimate of measurement.fields) {
    if (estimate.type !== "relative") continue;
    const ratios: number[] = estimate.ratios.flatMap(
      (
        { to, ratio }: IAutoMovieRecoveryPhotoEstimate.IRatio<AutoMovieRecoveryHumanPhotoField>,
      ): number[] =>
        to === "stature" ? [ratio] : [],
    );
    if (ratios.length === 0) continue;
    anatomy[estimate.field] = (stature / ratios.length) *
      ratios.reduce((sum: number, ratio: number): number => sum + ratio, 0);
    fields.push(estimate.field);
  }
  return fields.length === 0
    ? null
    : {
        parameters: { ...parameters, body: { ...parameters.body, anatomy } },
        fields,
      };
}
