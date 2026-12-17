import { detectPhotoHair } from "../src/internal/photo-runtime/package/detectPhotoHair";
import type { IPhotoHairResult } from "../src/photo/runtime/structures/IPhotoHairResult";

/** One still per worker. Never transfer a caller-owned image buffer back. */
self.onmessage = async (event: MessageEvent<ImageData>): Promise<void> => {
  try {
    const result: IPhotoHairResult = await detectPhotoHair(event.data, new URL("hair/", location.href));
    self.postMessage(result, { transfer: [result.mask.buffer] });
  } catch {
    self.postMessage(null, { transfer: [] });
  }
};
