import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import { fitSphereDistance } from "./fitSphereDistance";
import { formatInspectionCameraView } from "./formatInspectionCameraView";

/**
 * Move a drawn camera along its own line of sight so that a box's bounding
 * sphere fills the narrower side of the picture, and write it as a fixed view.
 *
 * With radius `R`, a perspective camera stands at `R / sin(a)` for the narrower
 * half angle `a`, its near plane halfway to the sphere and its far plane four
 * radii behind it. An orthographic one spans `2R` across the shorter side. A
 * box that is one point has no size to fit: it takes the radius of the first of
 * `sizes` that has one, and when none has, the camera stays and turns to the
 * point.
 *
 * @returns The view text, or null when a camera that only turns already stands
 *   at the point.
 */
export function frameInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IFrameProps,
): string | null {
  const { record }: AutoMovieRenderInspectionCamera.IFrameProps = props;
  const centre: IAutoMovieVector3 = {
    x: (props.bounds.min.x + props.bounds.max.x) / 2,
    y: (props.bounds.min.y + props.bounds.max.y) / 2,
    z: (props.bounds.min.z + props.bounds.max.z) / 2,
  };
  const radius: number =
    [props.bounds, ...props.sizes].map(radiusOf).find(isPositive) ?? 0;
  if (radius === 0) {
    if (
      centre.x === record.position.x &&
      centre.y === record.position.y &&
      centre.z === record.position.z
    )
      return null;
    return formatInspectionCameraView(
      { ...record, target: centre },
      props.delivery,
    );
  }

  const sight: IAutoMovieVector3 = {
    x: record.target.x - record.position.x,
    y: record.target.y - record.position.y,
    z: record.target.z - record.position.z,
  };
  const length: number = Math.hypot(sight.x, sight.y, sight.z);
  const orthographic: boolean = record.projection === "orthographic";
  // Two radii put a fixed orthographic view's own clips half a radius ahead of
  // the eye and four radii behind the sphere.
  const distance: number =
    orthographic || record.fovDeg === null
      ? radius * 2
      : fitSphereDistance(radius, {
          fovDeg: record.fovDeg,
          aspect: props.width / props.height,
        });
  return formatInspectionCameraView(
    {
      ...record,
      position: {
        x: centre.x - (sight.x / length) * distance,
        y: centre.y - (sight.y / length) * distance,
        z: centre.z - (sight.z / length) * distance,
      },
      target: centre,
      metresPerPixel: orthographic
        ? (2 * radius) / Math.min(props.width, props.height)
        : null,
      ...(orthographic
        ? { near: distance / 4, far: distance * 3.5 }
        : {
            near: Math.max((distance - radius) / 2, radius / 1000),
            far: distance + radius * 5,
          }),
    },
    props.delivery,
  );
}

/** Half the diagonal of a box. */
function radiusOf(bounds: IAutoMovieRenderViewerSubjectBounds): number {
  return (
    Math.hypot(
      bounds.max.x - bounds.min.x,
      bounds.max.y - bounds.min.y,
      bounds.max.z - bounds.min.z,
    ) / 2
  );
}

function isPositive(value: number): boolean {
  return value > 0;
}
