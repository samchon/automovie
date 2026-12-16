import type { IAutoMovieRecoveryHumanPhotoReading } from "@automovie/interface";

import type { IRecoveryHumanPhotoValue } from "./IRecoveryHumanPhotoValue";

/** Attaches each photo reading's residual from the measure's value. */
export function centerRecoveryHumanPhotoReadings(
  values: readonly IRecoveryHumanPhotoValue[],
  center: number,
): IAutoMovieRecoveryHumanPhotoReading[] {
  return values.map(
    (value: IRecoveryHumanPhotoValue): IAutoMovieRecoveryHumanPhotoReading => ({
      ...value,
      residual: value.value - center,
    }),
  );
}
