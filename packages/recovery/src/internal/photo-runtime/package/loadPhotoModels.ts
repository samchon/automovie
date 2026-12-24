import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoEngine } from "../../../photo/runtime/structures/IPhotoEngine";
import type { IPhotoDetectorLoadRequest } from "../photo-detector/IPhotoDetectorLoadRequest";
import type { IPhotoDetectors } from "../photo-detector/IPhotoDetectors";
import { openPhotoDetectors } from "../photo-detector/openPhotoDetectors";
import { BLAZEPOSE_ENGINE } from "../photo-engine/BLAZEPOSE_ENGINE";
import { FACE_MESH_ENGINE } from "../photo-engine/FACE_MESH_ENGINE";

/** The engines the packaged worker holds, by the name a model set gives. */
const ENGINES: Readonly<Record<string, IPhotoEngine>> = {
  blazepose: BLAZEPOSE_ENGINE,
  "face-mesh": FACE_MESH_ENGINE,
};

/** Open a model set's detectors for one subject inside the worker. */
export function loadPhotoModels(
  request: IPhotoDetectorLoadRequest,
  signal: AbortSignal,
): Promise<IPhotoDetectorResult<IPhotoDetectors>> {
  return openPhotoDetectors(request, ENGINES, location.href, signal);
}
