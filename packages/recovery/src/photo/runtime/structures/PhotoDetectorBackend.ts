/**
 * The TensorFlow.js backend that runs the detectors.
 *
 * - `cpu`: JavaScript kernels, needing no graphics API.
 * - `webgl`: WebGL 2 on an `OffscreenCanvas` in the worker.
 */
export type PhotoDetectorBackend = "cpu" | "webgl";
