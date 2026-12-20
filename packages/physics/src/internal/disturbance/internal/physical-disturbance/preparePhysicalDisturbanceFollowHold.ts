import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** Prepare the pivot's hold on a support. */
export function preparePhysicalDisturbanceFollowHold(
  support: readonly PhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside: (point: PhysicalPlanarPolygon.IPoint) => boolean,
): IPhysicalDisturbanceFollowHold {
  return {
    inside,
    project: preparePlanarPolygonProject(support, inside),
    crossing: preparePhysicalDisturbanceFollowCrossing(support, omega, inside),
    reentry: preparePhysicalDisturbanceFollowReentry(support, omega),
  };
}
