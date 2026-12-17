import * as THREE from "three";

import type { AutoMovieRenderInspectionOverlay } from "../../scene/inspection/AutoMovieRenderInspectionOverlay";
import { createInspectionDotsImplementation } from "./createInspectionDotsImplementation";

/**
 * Create one screen-sized, unlit point per xyz vertex with its matching
 * colour. Position and colour buffers remain shared with the returned object
 * so the caller can update positions in place. Points are three stroke widths
 * across. Xray disables depth testing; otherwise the shader leads points
 * toward camera.
 *
 * @throws {Error} When buffer lengths differ or are not xyz triples.
 */
export function createInspectionDots(
  props: AutoMovieRenderInspectionOverlay.ICreateDotsProps,
): THREE.Points {
  return createInspectionDotsImplementation(
    props.positions,
    props.colors,
    props.options,
  );
}
