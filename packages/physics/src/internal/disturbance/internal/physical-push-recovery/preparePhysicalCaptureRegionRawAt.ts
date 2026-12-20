import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalOneStepCaptureRegion } from "../../physics/dynamics/PhysicalOneStepCaptureRegion";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonVisible } from "../planar-polygon/preparePlanarPolygonVisible";
import { PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER } from "./PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER";
import { PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS } from "./PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS";
import { preparePhysicalCaptureRegionRay } from "./preparePhysicalCaptureRegionRay";

export function preparePhysicalCaptureRegionRawAt(
  range: number,
): (
  foot: readonly PhysicalPlanarPolygon.IPoint[],
) => (input: PhysicalOneStepCaptureRegion.ICapture) => (
  remaining: number,
) => PhysicalPlanarPolygon.IPoint[] | undefined {
  const radius: number =
    PHYSICAL_CAPTURE_REGION_APPROXIMATION_MULTIPLIER *
    range;
  const alphas: readonly number[] = Array.from(
    {
      length:
        PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS -
        1,
    },
    (_: unknown, i: number): number =>
      (i + 1) /
      (PHYSICAL_CAPTURE_REGION_KINEMATIC_LIMIT_POINTS +
        1),
  );
  return (foot: readonly PhysicalPlanarPolygon.IPoint[]) => {
    const centroid: PhysicalPlanarPolygon.IPoint =
      planarPolygonCentroid(foot);
    const visible: (
      observer: PhysicalPlanarPolygon.IPoint,
    ) => PhysicalPlanarPolygon.IPoint[] | undefined =
      preparePlanarPolygonVisible(foot);
    const ray: ReturnType<typeof preparePhysicalCaptureRegionRay> = preparePhysicalCaptureRegionRay(
      centroid,
      radius,
    );
    return ({ capture, omega }) => {
      // 1. Capture within the support permits stepping to any reachable point.
      const extremes = visible(capture);
      if (extremes === undefined) return () => undefined;
      return (remaining) => {
        // 2. Each extreme's predicted capture point and its ray's point on the
        // far circle (l.177-209; CaptureRegionMathTools l.17-71).
        const raw: PhysicalPlanarPolygon.IPoint[] = [];
        let first: PhysicalPlanarPolygon.IPoint = {
          x: 0,
          y: 0,
        };
        let last: PhysicalPlanarPolygon.IPoint = {
          x: 0,
          y: 0,
        };
        const growth: number = Math.exp(omega * Math.max(0, remaining));
        for (let i: number = 0; i < extremes.length; i++) {
          const cop: PhysicalPlanarPolygon.IPoint = extremes[i]!;
          const predicted: PhysicalPlanarPolygon.IPoint = {
            x: (capture.x - cop.x) * growth + cop.x,
            y: (capture.y - cop.y) * growth + cop.y,
          };
          raw.push(predicted);
          const extreme: PhysicalPlanarPolygon.IPoint | undefined = ray(
            predicted,
            { x: predicted.x - cop.x, y: predicted.y - cop.y },
          );
          if (!extreme) return [];
          raw.push(extreme);
          const direction: PhysicalPlanarPolygon.IPoint = {
            x: extreme.x - centroid.x,
            y: extreme.y - centroid.y,
          };
          if (i === 0) first = direction;
          else last = direction;
        }

        // The circle's points between the first and last directions, turning from
        // the first clockwise by the angle between them (l.211-218;
        // CaptureRegionMathTools l.77-102).
        const between: number = Math.abs(
          Math.atan2(
            first.x * last.y - first.y * last.x,
            first.x * last.x + first.y * last.y,
          ),
        );
        const span: number = Math.hypot(first.x, first.y);
        for (const alpha of alphas) {
          const angle: number = between * alpha;
          const cos: number = Math.cos(angle);
          const sin: number = Math.sin(angle);
          raw.push({
            x: centroid.x + ((first.x * cos + first.y * sin) / span) * radius,
            y: centroid.y + ((-first.x * sin + first.y * cos) / span) * radius,
          });
        }

        return planarPolygonHull(raw);
      };
    };
  };
}
