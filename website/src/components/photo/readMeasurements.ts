import type { IAutoMovieRecoveryHumanPhotoMeasurement } from "@automovie/interface";

import { photoView } from "./photoMarks";
import type { IPhotoSheet } from "./photoMarks";

interface IProblem {
  problem: string;
}

interface IMeasured {
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
}

/** Convert the current confirmed marks only. Photos never enter the recovery request. */
export async function readMeasurements(
  photos: IPhotoSheet[],
  stature?: number,
): Promise<IProblem | IMeasured> {
  if (stature !== undefined && !(stature >= 400 && stature <= 2500))
    return { problem: "Enter a height between 400 and 2500 mm, or leave it blank." };
  for (const [i, { marks }] of photos.entries()) {
    const { length, pixels } = marks;
    if (length === undefined && pixels === undefined) continue;
    if (length === undefined || pixels === undefined || !(length > 0 && pixels > 0 && Number.isFinite(length / pixels)))
      return { problem: `Photo ${i + 1} needs both reference lengths above zero, or both blank.` };
  }
  const { AutoMovieRecoveryHumanPhoto } = await import("@automovie/recovery");
  const result = AutoMovieRecoveryHumanPhoto.measure({ views: photos.map(photoView), stature });
  if (!result.success) return { problem: result.errors.map((error) =>
    error.path.replace(/^\$input\.views\[(\d+)\]/, (_, i: string) => "Photo " + (Number(i) + 1)) +
    " · " + error.fix).join(" ") };
  return { measurement: result.value };
}
