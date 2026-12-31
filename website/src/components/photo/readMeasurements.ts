import type { IAutoMovieRecoveryHumanPhotoMeasurement } from "@automovie/interface";

import { describeFindings, previewFindings } from "../../stage/previewFindings";
import type { IPhotoSheet } from "./photoMarks";

interface IMeasured {
  measurement: IAutoMovieRecoveryHumanPhotoMeasurement;
  /** What was left out of the measurement. */
  problem?: string;
}

/** Convert the current confirmed marks only. Photos never enter the recovery request. */
export async function readMeasurements(
  photos: IPhotoSheet[],
  stature?: number,
): Promise<IMeasured> {
  const { measureMarks } = await import("@automovie/recovery/photo");
  const result = measureMarks(photos, stature);
  const { text } = describeFindings(previewFindings(result).map((finding) => ({
    ...finding,
    path: finding.path.replace(/^\$input\.views\[(\d+)\]/, (_, i: string) => "Photo " + (Number(i) + 1)),
  })));
  return text ? { measurement: result.value, problem: text } : { measurement: result.value };
}
