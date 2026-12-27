import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import type { IBoxFit } from "./IBoxFit";
import { fitBoxView } from "./fitBoxView";
import { formatInspectionCameraView } from "./formatInspectionCameraView";

/**
 * Move a drawn camera along its own line of sight so that a box's corners touch
 * the edge of the picture, and write it as a fixed view.
 *
 * A box that is one point has no size to fit: it takes the size of the first of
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
  const halfExtent: IAutoMovieVector3 | undefined = [
    props.bounds,
    ...props.sizes,
  ]
    .map(halfExtentOf)
    .find(({ x, y, z }: IAutoMovieVector3): boolean => Math.max(x, y, z) > 0);
  if (halfExtent === undefined) {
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
  const length: number = AutoMovieGeometryMath.hypot(sight.x, sight.y, sight.z);
  const orthographic: boolean = record.projection === "orthographic";
  const back: IAutoMovieVector3 = {
    x: -sight.x / length,
    y: -sight.y / length,
    z: -sight.z / length,
  };
  const fit: IBoxFit = fitBoxView({
    ...{ halfExtent, back },
    up: record.up,
    aspect: props.width / props.height,
    margin: 1,
    fovDeg: orthographic ? null : record.fovDeg,
    far: props.delivery.far,
  });
  return formatInspectionCameraView(
    {
      ...record,
      position: {
        x: centre.x + back.x * fit.distance,
        y: centre.y + back.y * fit.distance,
        z: centre.z + back.z * fit.distance,
      },
      target: centre,
      metresPerPixel: orthographic ? (2 * fit.half) / props.height : null,
      near: fit.near,
      far: fit.far,
    },
    props.delivery,
  );
}

/** Half a box's size along each axis. */
function halfExtentOf({
  min,
  max,
}: IAutoMovieRenderViewerSubjectBounds): IAutoMovieVector3 {
  return {
    x: (max.x - min.x) / 2,
    y: (max.y - min.y) / 2,
    z: (max.z - min.z) / 2,
  };
}
