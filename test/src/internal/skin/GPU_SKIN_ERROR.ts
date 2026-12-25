/**
 * Metres that a skin drawn by the GPU may differ from the same skin on the CPU.
 *
 * The GPU computes in binary32, which holds a coordinate of two metres to
 * 1.2e-7 m. A few such roundings add up on the way of a vertex, and a wrong
 * weight, joint or morph moves it by far more.
 */
export const GPU_SKIN_ERROR: number = 1e-6;
