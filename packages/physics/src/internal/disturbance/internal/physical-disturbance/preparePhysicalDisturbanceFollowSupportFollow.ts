import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowHold } from "./preparePhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowReference } from "./preparePhysicalDisturbanceFollowReference";

export function preparePhysicalDisturbanceFollowSupportFollow(
  support: readonly PhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside = preparePlanarPolygonInside(support),
): (
  reference: PhysicalDisturbanceForm.IReference,
) => PhysicalDisturbanceFollow.IPreparedFollow {
  const hold: IPhysicalDisturbanceFollowHold | undefined =
    support.length < 3
      ? undefined
      : preparePhysicalDisturbanceFollowHold(support, omega, inside);
  return (reference) => preparePhysicalDisturbanceFollowReference(
    reference,
    omega,
    hold,
  );
}
