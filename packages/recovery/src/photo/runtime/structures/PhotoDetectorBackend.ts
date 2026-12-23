/**
 * The device that runs the detectors, by the name its engines give it.
 *
 * The packaged engines run on TensorFlow.js and know `cpu`, its JavaScript
 * kernels without any graphics API, and `webgl`. An engine of the host may
 * know others.
 */
export type PhotoDetectorBackend = string;
