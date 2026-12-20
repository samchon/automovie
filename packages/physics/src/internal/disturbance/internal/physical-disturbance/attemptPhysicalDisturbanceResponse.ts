import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import type { PhysicalFootstepAdjustor } from "../../physics/dynamics/PhysicalFootstepAdjustor";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { preparePhysicalFootstepAdjustorAdjust } from "../physical-push-recovery/preparePhysicalFootstepAdjustorAdjust";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { toPhysicalSupportSpanContactsWorld } from "../physical-support/toPhysicalSupportSpanContactsWorld";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { PHYSICAL_DISTURBANCE_FORM_ZULU } from "./PHYSICAL_DISTURBANCE_FORM_ZULU";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { followPhysicalDisturbanceFollow } from "./followPhysicalDisturbanceFollow";
import { mergePhysicalDisturbanceResponse } from "./mergePhysicalDisturbanceResponse";
import { outlinePhysicalDisturbanceForm } from "./outlinePhysicalDisturbanceForm";
import { preferredPhysicalDisturbancePlacement } from "./preferredPhysicalDisturbancePlacement";
import { preparePhysicalDisturbancePlacementPlan } from "./preparePhysicalDisturbancePlacementPlan";
import { preparePhysicalDisturbancePlacementReachable } from "./preparePhysicalDisturbancePlacementReachable";
import { segmentedPhysicalDisturbanceForm } from "./segmentedPhysicalDisturbanceForm";
import { supportPhysicalDisturbanceResponseOf } from "./supportPhysicalDisturbanceResponseOf";

export function attemptPhysicalDisturbanceResponse(
  scope: PhysicalDisturbanceResponse.IResponse,
  stance: readonly PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[],
  swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
): PhysicalDisturbanceResponse.IAttemptResult {
  const support = supportPhysicalDisturbanceResponseOf(stance);
  const reachable: (
    remaining: number,
  ) => PhysicalPlanarPolygon.IPoint[] =
    preparePhysicalDisturbancePlacementReachable(
      scope,
      swing,
      support,
      stance,
    )(scope.state);
  const preferred = preferredPhysicalDisturbancePlacement(
    reachable,
    PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime,
    scope.swingTimes,
  );
  if (preferred.time <= 0) return { holds: false, capturable: false };
  const duration: number = Math.max(
    PHYSICAL_DISTURBANCE_FORM_ZULU.minimumSwingTime,
    Math.min(PHYSICAL_DISTURBANCE_FORM_ZULU.swingTime, preferred.time),
  );
  const region: PhysicalPlanarPolygon.IPoint[] =
    duration === preferred.time && preferred.region !== undefined
      ? preferred.region
      : reachable(duration);
  if (region.length < 3) return { holds: false, capturable: true };
  const projected: PhysicalFootstepAdjustor.IResult =
    preparePhysicalFootstepAdjustorAdjust({
      support: planarPolygonCentroid(support),
      region,
    })({
      position: toPhysicalSupportSpanContactsLocal(swing.frame.origin),
      outline: planarPolygonHull(outlinePhysicalDisturbanceForm(swing).map(toPhysicalSupportSpanContactsLocal)),
    });
  const trial: PhysicalDisturbanceForm.IState =
    followPhysicalDisturbanceFollow({
      phase: "single",
      reference: segmentedPhysicalDisturbanceForm(
        scope.t,
        preparePhysicalDisturbancePlacementPlan(
          scope,
          mergePhysicalDisturbanceResponse(stance, swing, support),
          swing,
        )(
          toPhysicalSupportSpanContactsWorld(projected.position),
          duration,
        ),
      ),
      support,
      start: scope.t,
      end: scope.t + duration,
      xi: scope.state.xi,
      c: scope.state.c,
      omega: scope.omega,
    }).state;
  const facing: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld({
      origin: { x: 0, z: 0 },
      forward: swing.frame.forward,
    });
  const holding: PhysicalPlanarPolygon.IPoint[] = planarPolygonHull(
    swing.polygon.map(
      (
        v: PhysicalPlanarPolygon.IPoint,
      ): PhysicalPlanarPolygon.IPoint =>
        toPhysicalSupportSpanContactsLocal(
          addPhysicalDisturbanceForm(trial.xi, facing(v), -1),
        ),
    ),
  );
  return {
    holds: preparePlanarPolygonIntersect(holding)(region).length >= 3,
    capturable: true,
  };
}
