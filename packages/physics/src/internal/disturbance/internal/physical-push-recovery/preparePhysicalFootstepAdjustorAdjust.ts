import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalFootstepAdjustor } from "../../physics/dynamics/PhysicalFootstepAdjustor";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { scalePlanarPolygon } from "../planar-polygon/scalePlanarPolygon";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE";
import { PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR } from "./PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR";

export function preparePhysicalFootstepAdjustorAdjust(
  prepared: PhysicalFootstepAdjustor.IPrepareInput,
): (
  input: PhysicalFootstepAdjustor.IInput,
) => PhysicalFootstepAdjustor.IResult {
  const { support, region }: PhysicalFootstepAdjustor.IPrepareInput = prepared;
  if (region.length === 0)
    return (
      input: PhysicalFootstepAdjustor.IInput,
    ): PhysicalFootstepAdjustor.IResult => ({
      position: { ...input.position },
      adjusted: false,
    });

  // The region's boundary beyond its centroid, away from the support
  // (l.120-147).
  const centroid: PhysicalPlanarPolygon.IPoint = planarPolygonCentroid(
    region,
  );
  const dx: number = centroid.x - support.x;
  const dy: number = centroid.y - support.y;
  const length: number = Math.hypot(dx, dy);
  const far: PhysicalPlanarPolygon.IPoint = {
    x:
      centroid.x +
      (dx / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
    y:
      centroid.y +
      (dy / length) *
        PHYSICAL_FOOTSTEP_ADJUSTOR_PROJECTION_DISTANCE,
  };
  const moved: PhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonProject(region)(far);
  return (
    input: PhysicalFootstepAdjustor.IInput,
  ): PhysicalFootstepAdjustor.IResult => {
    // The touchdown outline shrunk to half about the footstep (l.156-166)
    // meets the region: the footstep stays (l.89-100).
    const touchdown: PhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
      scalePlanarPolygon(
        input.outline,
        input.position,
        PHYSICAL_FOOTSTEP_ADJUSTOR_SHRINK_TOUCHDOWN_POLYGON_FACTOR,
      ),
    );
    return preparePlanarPolygonIntersect(touchdown)(region)
      .length > 0
      ? { position: { ...input.position }, adjusted: false }
      : { position: { ...moved }, adjusted: true };
  };
}
