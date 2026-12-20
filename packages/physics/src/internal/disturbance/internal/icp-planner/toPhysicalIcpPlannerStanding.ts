import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalIcpPlanner } from "../../physics/solver/PhysicalIcpPlanner";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { planarPolygonHull } from "../planar-polygon/planarPolygonHull";
import { preparePlanarPolygonLocal } from "../planar-polygon/preparePlanarPolygonLocal";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import { preparePlanarPolygonWorld } from "../planar-polygon/preparePlanarPolygonWorld";
import { shrinkPlanarPolygon } from "../planar-polygon/shrinkPlanarPolygon";
import { PHYSICAL_ICP_PLANNER_DEFAULTS } from "./PHYSICAL_ICP_PLANNER_DEFAULTS";
import { midPhysicalIcpPlannerToolsFeet } from "./midPhysicalIcpPlannerToolsFeet";
import { transferPhysicalIcpPlanner } from "./transferPhysicalIcpPlanner";

export function toPhysicalIcpPlannerStanding(
  input: PhysicalIcpPlanner.IToStandingInput,
): PhysicalIcpPlanner.ITransferPlan {
  const p: PhysicalIcpPlanner.IParameters = {
    ...PHYSICAL_ICP_PLANNER_DEFAULTS,
    ...input.parameters,
  };
  const { left, right } = input.feet;
  const toLeft: (
    point: PhysicalPlanarPolygon.ILocalPoint,
  ) => PhysicalPlanarPolygon.IPoint =
    preparePlanarPolygonLocal(left.frame);
  const fromRight: (
    point: PhysicalPlanarPolygon.IPoint,
  ) => PhysicalIcpPlannerTools.IFloor =
    preparePlanarPolygonWorld(right.frame);
  const support: PhysicalPlanarPolygon.IPoint[] = planarPolygonHull([
    ...left.polygon,
    ...right.polygon.map(
      (
        v: PhysicalPlanarPolygon.IPoint,
      ): PhysicalPlanarPolygon.IPoint =>
        toLeft(fromRight(v)),
    ),
  ]);
  const hold: PhysicalIcpPlannerTools.IFloor = preparePlanarPolygonWorld(
    left.frame,
  )(
    preparePlanarPolygonProject(
      shrinkPlanarPolygon(support, p.holdShrink),
    )(toLeft(input.center)),
  );
  const soles: PhysicalIcpPlanner.ISoles = {
    left: left.frame,
    right: right.frame,
  };
  const middle: PhysicalPlanarPolygon.IFrame = midPhysicalIcpPlannerToolsFeet(
    left.frame,
    right.frame,
    {
      origin: { x: 0, z: 0 },
      forward: { x: 1, z: 0 },
    },
  );
  function distance(frame: PhysicalPlanarPolygon.IFrame): number {
    return Math.hypot(
      input.desired.x - frame.origin.x,
      input.desired.z - frame.origin.z,
    );
  }
  const initial: PhysicalIcpPlanner.IAttachment =
    distance(middle) <
    distance(input.support === "left" ? soles.left : soles.right)
      ? "midFeet"
      : input.support;
  const rest: PhysicalIcpPlannerTools.IState = {
    position: hold,
    velocity: { x: 0, z: 0 },
  };
  return transferPhysicalIcpPlanner(p, soles, middle, initial, rest, rest);
}
