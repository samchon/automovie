import * as THREE from "three";

import type { AutoMovieRenderSceneLayout } from "../../scene/assembly/AutoMovieRenderSceneLayout";
import {
  createClosedSphereGeometry as createClosedSphereGeometryImplementation,
} from "../soft-surface/createClosedSphereGeometry";

/**
 * Create a complete sphere with one exact positional sample at its periodic
 * seam. The two UV columns keep separate indices and coordinates, while the
 * last column reuses the first column's position and normal. This preserves
 * exact closure after a shared rigid world transform. A nonpositive radius or
 * a collapsed indexed triangle refuses; the admissible radius depends on the
 * requested tessellation. The returned geometry is caller-owned and should be
 * disposed when its consumers retire.
 */
export const createRenderSphereGeometry = function createClosedSphereGeometry(
  props: AutoMovieRenderSceneLayout.ICreateClosedSphereGeometryProps = {},
): THREE.SphereGeometry {
  return createClosedSphereGeometryImplementation(
    props.radius,
    props.widthSegments,
    props.heightSegments,
  );
};
