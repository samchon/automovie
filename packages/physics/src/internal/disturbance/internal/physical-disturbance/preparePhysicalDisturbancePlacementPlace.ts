import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbancePlacement } from "../../physics/dynamics/PhysicalDisturbancePlacement";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalFootstepAdjustor } from "../../physics/dynamics/PhysicalFootstepAdjustor";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN } from "../physical-push-recovery/PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN";
import { preparePhysicalFootstepAdjustorAdjust } from "../physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";
import { preferredPhysicalDisturbancePlacement } from "./preferredPhysicalDisturbancePlacement";

export function preparePhysicalDisturbancePlacementPlace(
  scope: PhysicalDisturbanceResponse.IResponse,
  swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly PhysicalPlanarPolygon.IPoint[],
  reachable: (remaining: number) => PhysicalPlanarPolygon.IPoint[],
): (
  from: PhysicalIcpPlannerTools.IFloor,
  remaining: number,
) => PhysicalDisturbancePlacement.IPlaceResult {
  const { recovery }: PhysicalDisturbanceResponse.IResponse =
    scope;
  const center = planarPolygonCentroid(support);
  return (
    from: PhysicalIcpPlannerTools.IFloor,
    remaining: number,
  ): PhysicalDisturbancePlacement.IPlaceResult => {
    const { time: t, region: candidate } = preferredPhysicalDisturbancePlacement(
      reachable,
      remaining,
      scope.swingTimes,
    );
    const region: PhysicalPlanarPolygon.IPoint[] =
      t > 0 ? (candidate ?? reachable(t)) : [];
    const kept: PhysicalDisturbancePlacement.IPlaceResult = {
      target: from,
      viable: region.length > 0,
      adjusted: false,
      preferred: t,
      region,
      recovery,
    };
    if (
      region.length === 0 ||
      !recovery.large ||
      recovery.recovering ||
      remaining < PHYSICAL_PUSH_RECOVERY_MINIMUM_TIME_TO_REPLAN
    )
      return kept;
    const adjusted: PhysicalFootstepAdjustor.IResult =
      preparePhysicalFootstepAdjustorAdjust({
        support: center,
        region,
      })({
        position: toPhysicalSupportSpanContactsLocal(from),
        outline: planarPolygonHull(
          outlinePhysicalDisturbanceForm({ ...swing, frame: { ...swing.frame, origin: from } }).map(
            toPhysicalSupportSpanContactsLocal,
          ),
        ),
      });
    if (!adjusted.adjusted) return kept;
    return {
      target: toPhysicalSupportSpanContactsWorld(adjusted.position),
      viable: true,
      adjusted: true,
      preferred: t,
      region,
      recovery: { ...recovery, recovering: true },
    };
  };
}
