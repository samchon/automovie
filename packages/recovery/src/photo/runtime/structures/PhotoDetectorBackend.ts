/**
 * The TensorFlow.js backend that runs the detectors.
 *
 * - `cpu`: JavaScript kernels, needing no graphics API.
 * - `webgl`: WebGL in the browser.
 */
export type PhotoDetectorBackend = "cpu" | "webgl";
