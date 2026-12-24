import { AutoMovieGeometryPlanarArea } from "@automovie/geometry";

import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalPushRecovery } from "../../physics/dynamics/PhysicalPushRecovery";
import { physicalPushRecoverySelectSwingTime } from "../physical-push-recovery/physicalPushRecoverySelectSwingTime";
import { physicalPushRecoverySwingTimes } from "../physical-push-recovery/physicalPushRecoverySwingTimes";
const { measure: measurePlanarArea } = AutoMovieGeometryPlanarArea;
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";

export function preferredPhysicalDisturbancePlacement(
  reachable: (
    remaining: number,
  ) => PhysicalPlanarPolygon.IPoint[],
  remaining: number,
  swingTimes: readonly number[],
): PhysicalPushRecovery.ISwingTime {
  return physicalPushRecoverySelectSwingTime(
    remaining === PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime
      ? swingTimes
      : physicalPushRecoverySwingTimes(
          remaining,
          PHYSICAL_DISTURBANCE_FORM_ZULU.controlDt,
        ),
    reachable,
    (polygon) => measurePlanarArea(polygon) !== 0,
  );
}
