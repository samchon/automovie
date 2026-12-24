import type { IAutoMovieRecoveryHumanPhotoMeasurement } from "@automovie/interface";

import type { IPhotoSheet } from "./photoMarks";

interface IProblem {
  problem: string;
}

interface IMeasured {
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
  /** What was left out of the measurement. */
  problem?: string;
}

/** Convert the current confirmed marks only. Photos never enter the recovery request. */
export async function readMeasurements(
  photos: IPhotoSheet[],
  stature?: number,
): Promise<IProblem | IMeasured> {
  if (stature !== undefined && (stature < 400 || stature > 2500))
    return { problem: "Enter a height between 400 and 2500 mm, or leave it blank." };
  const { measureMarks } = await import("@automovie/recovery/photo");
  const result = measureMarks(photos, stature);
  if (!result.success) return { measurement: result.value, problem: result.errors.map((error) =>
    error.path.replace(/^\$input\.views\[(\d+)\]/, (_, i: string) => "Photo " + (Number(i) + 1)) +
    " · " + error.fix).join(" ") };
  return { measurement: result.value };
}
