import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoDetectorSession } from "../../../photo/runtime/structures/IPhotoDetectorSession";
import { loadPhotoRuntime } from "../photo-model/loadPhotoRuntime";
import type { IPhotoDetectorLoadRequest } from "./IPhotoDetectorLoadRequest";
import type { IPhotoDetectors } from "./IPhotoDetectors";
import { closePhotoDetectors } from "./closePhotoDetectors";
import { detectPhoto } from "./detectPhoto";
import { openPhotoDetectors } from "./openPhotoDetectors";

/** Keep verified graphs for this subject only. Each read decodes its own image. */
export async function loadPhotoSession(
  request: IPhotoDetectorLoadRequest,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectorSession>> {
  const { engines, models } = await loadPhotoRuntime(request.models, signal);
  const opened: IPhotoDetectorResult<IPhotoDetectors> = await openPhotoDetectors(
    { ...request, models }, engines, location.href, signal,
  );
  if (!opened.success) return opened;
  return {
    success: true,
    value: {
      detect(image, budget, face) {
        return detectPhoto(opened.value, {
          image, budget, regions: face === null ? [] : "length" in face ? face : [face],
        }, signal);
      },
      close(): void { closePhotoDetectors(opened.value); },
    },
  };
}
