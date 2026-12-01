import {
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanArmSurfaceLiftReading } from "./IHumanArmSurfaceLiftReading";

/*
 * Read a contact's height above the outward side of its authored surface.
 * On the usual side, the nearest supporting normal certifies that the
 * outward ray's distance is nondecreasing. A point on the far side can have
 * positive point clearance too, though its ray passes through the collider.
 * There, the ray's least signed distance and the enclosing sphere bracket
 * the first admitted point on the authored side. The returned deficit is
 * how far to move in the site's normal to reach it.
 * Parameter at: The located site and its touched convex shape.
 * Returns: The reader of the clearance and linearisation direction, when there
 * is a surface, at the hand's current contact point in world metres.
 * @see Li, Luo, Tai and Yang (2021), Theorem 3.1, signed-distance convexity. https://arxiv.org/abs/2003.09600
 */
export function prepareHumanArmSurfaceLift(
  at: HumanArmTrajectoryPairs.ILocated,
): (contact: IAutoMovieVector3) => IHumanArmSurfaceLiftReading | undefined {
  if (at.normal === undefined || at.shape === undefined)
    return (): undefined => undefined;
  // Bound after narrowing: the reader below reads both.
  const normal: IAutoMovieVector3 = at.normal;
  const shape: NonNullable<HumanArmTrajectoryPairs.ILocated["shape"]> = at.shape;
  const height: number = at.height ?? at.gap(at.point);
  const gap: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  > = AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
    shape.pose,
    shape.shape,
  );
  const above: number = Math.max(0, height);
  const resolution: number = HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  return (contact: IAutoMovieVector3): IHumanArmSurfaceLiftReading => {
    const nearest: IAutoMoviePhysicalShapeNearest.IResult =
      AutoMovieEnginePhysics.physicalShapeNearest(
        shape.pose,
        shape.shape,
        contact,
        contact,
      );
    function local(): IHumanArmSurfaceLiftReading {
      return {
        metres: nearest.distance - height,
        normal: at.normalAt(contact),
      };
    }
    // A supporting normal is a subgradient of the convex signed distance.
    if (AutoMovieEngineVector3.dot(normal, nearest.normal) >= 0) return local();
    let high: number =
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(shape.centre, contact),
        normal,
      ) +
      shape.radius +
      above +
      resolution;
    if (high <= 0) return local();
    function point(distance: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        contact,
        AutoMovieEngineVector3.scale(normal, distance),
      );
    }
    const deepest: IAutoMoviePhysicalShapeNearest.IResult =
      AutoMovieEnginePhysics.physicalShapeNearest(
        shape.pose,
        shape.shape,
        contact,
        point(high),
      );
    if (deepest.distance >= height) return local();
    let low: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(deepest.at, contact),
      normal,
    );
    // The signed distance is nondecreasing after the ray's minimum. Keep the
    // outward bracket so its reported correction reaches the admitted side.
    while (high - low > resolution) {
      const mid: number = (low + high) / 2;
      const trial: IAutoMovieVector3 = point(mid);
      if (gap(trial, trial) < height) low = mid;
      else high = mid;
    }
    return { metres: -high, normal };
  };
}

