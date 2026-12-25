import "@tensorflow/tfjs-backend-cpu";
import "@tensorflow/tfjs-backend-webgl";

import type { IPhotoDetectorResult } from "../../../photo/runtime/structures/IPhotoDetectorResult";
import type { IPhotoSegmentation } from "../../../photo/runtime/structures/IPhotoSegmentation";
import { TFLITE_SEGMENTER_ENGINE } from "../photo-engine/TFLITE_SEGMENTER_ENGINE";
import type { IPhotoSegmentRequest } from "../photo-segment/IPhotoSegmentRequest";
import { segmentPhoto } from "../photo-segment/segmentPhoto";

/** One photo per worker. Never transfer a caller-owned image buffer back. */
self.onmessage = async (
  event: MessageEvent<IPhotoSegmentRequest>,
): Promise<void> => {
  const result: IPhotoDetectorResult<IPhotoSegmentation> = await segmentPhoto(
    event.data,
    { "tflite-segmenter": TFLITE_SEGMENTER_ENGINE },
    location.href,
  );
  self.postMessage(result, { transfer: result.success ? [result.value.labels.buffer] : [] });
};
