import { INSPECTION_DEPTH_LEAD } from "../../internal/diagnostic-overlays/INSPECTION_DEPTH_LEAD";

/**
 * How far a depth-tested inspection mark is drawn nearer the camera than it
 * lies, along its line of sight, in widths of its own stroke at its depth, so a
 * mark lying on a surface wins the depth test against that surface.
 *
 * A stroke lies flat to the picture, so half its width reaches past a surface
 * that slopes away from the camera at 45 degrees, at any distance and any size
 * of scene.
 */
export const AutoMovieRenderInspectionDepthLead: number = INSPECTION_DEPTH_LEAD;
