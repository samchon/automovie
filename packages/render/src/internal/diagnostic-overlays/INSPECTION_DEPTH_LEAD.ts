/**
 * How far a depth-tested inspection mark is drawn nearer the camera than it
 * lies, along its line of sight, in widths of its own stroke at its depth.
 *
 * A stroke lies flat to the picture, so half its width reaches past a surface
 * that slopes away from the camera at 45 degrees. That distance follows the
 * drawing's own size: it is a pixel's worth of the scene near and far, on a
 * ring and on a building.
 */
export const INSPECTION_DEPTH_LEAD: number = 0.5;
