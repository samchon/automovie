import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderSubjectViewpoint } from "../../scene/camera/AutoMovieRenderSubjectViewpoint";
import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/skeletal/IAutoMovieRenderViewerSubjectPose";
import type { IAutoMovieRenderViewerSubjectLens } from "../../scene/viewer/IAutoMovieRenderViewerSubjectLens";

/**
 * Resolve an inspection heading into a target one metre ahead: yaw zero faces
 * -Z, positive yaw faces -X, and positive pitch points upward. The returned
 * pose borrows position and lens; clip range is checked only by ordered
 * comparisons.
 *
 * @reference [Pharr, Jakob and Humphreys, Physically Based Rendering, 4th ed.,
 *   section 3.8](https://pbr-book.org/4ed/Geometry_and_Transformations/Spherical_Geometry).
 *   Spherical direction with elevation measured from the horizontal and Y
 *   up. One metre fixes a unit radius independently of the lens, raster or
 *   scene size. The conversion takes constant work for finite headings and
 *   rejects reversed or nonpositive clip distances.
 */
export function readSubjectPoseFromHeading(
  position: IAutoMovieVector3,
  headingDeg: AutoMovieRenderSubjectViewpoint.IHeading,
  lens: IAutoMovieRenderViewerSubjectLens,
  clip: AutoMovieRenderSubjectViewpoint.IClipPlanes,
): IAutoMovieRenderViewerSubjectPose {
  if (clip.near <= 0 || clip.far <= clip.near)
    throw new RangeError(
      `inspection clip range must satisfy 0 < near < far, not near=${clip.near} far=${clip.far}`,
    );
  const yaw: number = THREE.MathUtils.degToRad(headingDeg.yaw);
  const pitch: number = THREE.MathUtils.degToRad(headingDeg.pitch);
  const horizontal: number = AutoMovieGeometryMath.cos(pitch);
  // A point one metre ahead fixes orientation. It need not lie inside the
  // supplied clip range; looking toward it does not make it a visible subject.
  return {
    position,
    target: {
      x: position.x - AutoMovieGeometryMath.sin(yaw) * horizontal,
      y: position.y + AutoMovieGeometryMath.sin(pitch),
      z: position.z - AutoMovieGeometryMath.cos(yaw) * horizontal,
    },
    lens,
    near: clip.near,
    far: clip.far,
  };
}
