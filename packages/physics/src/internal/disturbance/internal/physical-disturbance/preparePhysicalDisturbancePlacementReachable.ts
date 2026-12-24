import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalSupportSpanContacts } from "../../physics/contact/PhysicalSupportSpanContacts";
import type { PhysicalBalanceTypes } from "../../physics/dynamics/PhysicalBalanceTypes";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalDisturbanceResponse } from "../../physics/dynamics/PhysicalDisturbanceResponse";
import { PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS } from "../physical-push-recovery/PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS";
import { physicalCaptureRegionReachable } from "../physical-push-recovery/physicalCaptureRegionReachable";
import { preparePhysicalSupportSpanContactsCaptureRegionAt } from "../physical-support/preparePhysicalSupportSpanContactsCaptureRegionAt";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonIntersect } from "../planar-polygon/preparePlanarPolygonIntersect";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbancePlacementReachable(
  scope: Pick<PhysicalDisturbanceResponse.IResponse, "input" | "omega">,
  swing: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  support: readonly PhysicalPlanarPolygon.IPoint[],
  stance: readonly PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot[] = [],
): (state: PhysicalDisturbanceForm.IState) =>
  (remaining: number) => PhysicalPlanarPolygon.IPoint[] {
  // On biped single support, IHMC OneStepCaptureRegionCalculator l.102-121
  // bounds the step reach from the planted stance sole so consecutive steps
  // cannot grow an unbounded inter-foot split across multiple capture steps.
  // Circumscribe the disc polygon (matching reachableFanOf) so chord facets
  // stay outside maximumStep rather than shrinking it by ~1.4%.
  const sole: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot | undefined =
    scope.input.feet.length === 2 && stance.length === 1
      ? stance[0]
      : undefined;
  const discHalf: number =
    Math.PI / (PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS - 1);
  const reach: PhysicalSupportSpanContacts.IReachAt<
    PhysicalDisturbanceForm.IState
  >[] = [
    {
      center: toPhysicalSupportSpanContactsLocal(
        sole ? sole.frame.origin : swing.frame.origin,
      ),
      radius: sole
        ? scope.input.maximumStep / Math.cos(discHalf)
        : scope.input.maximumStep,
    },
  ];
  const { leg } = swing;
  if (leg !== undefined && leg.length > leg.height)
    reach.push({
      center: ({ c }) => toPhysicalSupportSpanContactsLocal(
        addPhysicalDisturbanceForm(c, leg.hip),
      ),
      radius: Math.sqrt(
        leg.length * leg.length - leg.height * leg.height,
      ),
    });
  const capture = preparePhysicalSupportSpanContactsCaptureRegionAt(
    support,
    scope.omega,
    reach,
  );
  // On one sole of two the step also keeps to the sole's reachable fan, the
  // half plane on the swing side half the sole's width off its centre line
  // (`OneStepCaptureRegionCalculator` l.102-121, l.220-228), so no step
  // lands across the sole.
  const fan:
    | ((
        region: PhysicalPlanarPolygon.IPoint[],
      ) => PhysicalPlanarPolygon.IPoint[])
    | undefined =
    sole === undefined
      ? undefined
      : preparePlanarPolygonIntersect(
          reachableFanOf(sole, scope.input.maximumStep),
        );
  return (state) => {
    const at = capture(toPhysicalSupportSpanContactsLocal(state.xi), state);
    return (remaining) => {
      const region: PhysicalPlanarPolygon.IPoint[] = at(remaining);
      return fan === undefined || region.length === 0 ? region : fan(region);
    };
  };
}

/**
 * A sole's reachable fan in the world-aligned frame: the half disc on its
 * swing side, kept half the sole's width off its centre line
 * (`OneStepCaptureRegionCalculator` l.102-121), its chords outside `range`.
 */
function reachableFanOf(
  sole: PhysicalBalanceTypes.IPrepareDisturbanceSpanFoot,
  range: number,
): PhysicalPlanarPolygon.IPoint[] {
  const across: number[] = sole.polygon.map(({ y }) => y);
  const width: number = Math.max(...across) - Math.min(...across);
  const world = preparePlanarPolygonWorld(sole.frame);
  // The fan's vertices are PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS
  // - 1 on its arc, so a chord's midpoint lies cos(half the step) inside it.
  const half: number =
    Math.PI /
      (2 *
      (PHYSICAL_CAPTURE_REGION_MAX_CAPTURE_REGION_POLYGON_POINTS -
      2));
  return planarPolygonHull(
    physicalCaptureRegionReachable(
      sole.side,
      width,
      range / Math.cos(half),
    ).map((point) => toPhysicalSupportSpanContactsLocal(world(point))),
  );
}
