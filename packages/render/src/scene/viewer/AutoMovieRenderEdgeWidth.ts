import { EDGE_WIDTH } from "../../internal/render-modes/EDGE_WIDTH";

/**
 * Default 0.02 model-space normal extrusion for the inverted-hull outline pass.
 * For geometry expressed in metres with object and instance scales of one, this
 * is two centimetres; scaling changes world thickness and camera projection
 * changes screen line weight.
 */
export const AutoMovieRenderEdgeWidth: typeof EDGE_WIDTH = EDGE_WIDTH;
