import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { formatInspectionCameraView } from "./formatInspectionCameraView";

/**
 * Write a drawn camera as the fixed view that draws the same picture.
 *
 * A camera that was aimed keeps its target. One that was not has a target one
 * metre ahead, which says nothing about the scene; given what is drawn, its
 * target moves along the line of sight to the depth of the drawn box's centre.
 * When that centre is not ahead of the camera the target lies one radius of the
 * box beyond the near plane.
 */
export function holdInspectionCamera(
  props: AutoMovieRenderInspectionCamera.IHoldProps,
): string {
  const { record, bounds }: AutoMovieRenderInspectionCamera.IHoldProps = props;
  if (bounds === null || record.projection === "orthographic")
    return formatInspectionCameraView(record, props.delivery);
  const { position, target }: typeof record = record;
  const sight: IAutoMovieVector3 = {
    x: target.x - position.x,
    y: target.y - position.y,
    z: target.z - position.z,
  };
  const length: number = AutoMovieGeometryMath.hypot(sight.x, sight.y, sight.z);
  const ahead: number =
    (((bounds.min.x + bounds.max.x) / 2 - position.x) * sight.x +
      ((bounds.min.y + bounds.max.y) / 2 - position.y) * sight.y +
      ((bounds.min.z + bounds.max.z) / 2 - position.z) * sight.z) /
    length;
  const depth: number =
    ahead > 0
      ? ahead
      : record.near +
        AutoMovieGeometryMath.hypot(
          bounds.max.x - bounds.min.x,
          bounds.max.y - bounds.min.y,
          bounds.max.z - bounds.min.z,
        ) /
          2;
  return formatInspectionCameraView(
    {
      ...record,
      target: {
        x: position.x + (sight.x / length) * depth,
        y: position.y + (sight.y / length) * depth,
        z: position.z + (sight.z / length) * depth,
      },
    },
    props.delivery,
  );
}
