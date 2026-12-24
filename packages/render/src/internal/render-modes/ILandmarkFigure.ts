import type { IPoseLandmarks } from "./IPoseLandmarks";

/**
 * One body's points of a landmark set in the picture's pixels, by their ids. A
 * point that has no place in the picture is absent.
 */
export type ILandmarkFigure = ReadonlyMap<string, IPoseLandmarks.IPixel>;
