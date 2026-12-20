import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import type { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** A support's readers while the pivot is held on it. */
export interface IPhysicalDisturbanceFollowHold {
  inside: (point: PhysicalPlanarPolygon.IPoint) => boolean;
  project: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalPlanarPolygon.IPoint;
  crossing: ReturnType<typeof preparePhysicalDisturbanceFollowCrossing>;
  reentry: ReturnType<typeof preparePhysicalDisturbanceFollowReentry>;
}
