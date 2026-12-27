import type { IAutoMovieStagedSample } from "@automovie/interface";

/** Reads all bodies of a motion at one second. */
export type IMotionRow = (second: number) => IAutoMovieStagedSample;
