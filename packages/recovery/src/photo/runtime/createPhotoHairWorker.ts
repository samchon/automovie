import { photoModelRoot } from "../../internal/photo-runtime/photo-model/photoModelRoot";

/**
 * Start a single image hair worker using the detector's model directory.
 *
 * Send one 512 by 512 ImageData frame. Terminate the worker after its reply,
 * on cancellation or on error. Supply a factory to relocate the worker script.
 */
export function createPhotoHairWorker(
  models: string = "/models/photo",
  spawn?: () => Worker,
): Worker {
  const root: string = photoModelRoot(models);
  const worker: Worker = spawn ? spawn() : new Worker(root + "/PhotoHairWorker.js");
  worker.postMessage({ models: root });
  return worker;
}
