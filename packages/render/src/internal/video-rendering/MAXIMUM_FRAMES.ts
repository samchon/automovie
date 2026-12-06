/**
 * Most frames one video may hold: a million, eleven hours at 25 fps, which
 * bounds the frame files a render writes before it starts.
 */
export const MAXIMUM_FRAMES: number = 1_000_000;
