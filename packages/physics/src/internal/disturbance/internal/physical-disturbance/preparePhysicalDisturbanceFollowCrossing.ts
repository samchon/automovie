import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
const { powBinary64 } = AutoMovieGeometryBinary64Operations;
import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
const { bracketedBisection } = AutoMovieGeometryMath;
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { preparePlanarPolygonInside } from "../planar-polygon/preparePlanarPolygonInside";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFollowCrossing(
  support: readonly PhysicalPlanarPolygon.IPoint[],
  omega: number,
  within = preparePlanarPolygonInside(support),
): (
  value: (t: number) => PhysicalIcpPlannerTools.IState,
) => (
  held: PhysicalIcpPlannerTools.IFloor,
  d: PhysicalIcpPlannerTools.IFloor,
  split: readonly PhysicalDisturbanceFollow.ICrossingSplitItem[],
  start: number,
  end: number,
) => number {
  return (
    value: (t: number) => PhysicalIcpPlannerTools.IState,
  ): ((
    held: PhysicalIcpPlannerTools.IFloor,
    d: PhysicalIcpPlannerTools.IFloor,
    split: readonly PhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ) => number) =>
  (
    held: PhysicalIcpPlannerTools.IFloor,
    d: PhysicalIcpPlannerTools.IFloor,
    split: readonly PhysicalDisturbanceFollow.ICrossingSplitItem[],
    start: number,
    end: number,
  ): number => {
  if (end === Infinity) return end;
  const gain: number = 1 + (split[0]?.gain ?? 0);
  function inside(t: number): boolean {
    const desired: PhysicalIcpPlannerTools.IState = value(t);
    const xi: PhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      held,
      d,
      Math.exp(omega * (t - start)),
    );
    const pivot: PhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      addPhysicalDisturbanceForm(desired.position, desired.velocity, -1 / omega),
      addPhysicalDisturbanceForm(xi, desired.position, -1),
      gain,
    );
    return within(toPhysicalSupportSpanContactsLocal(pivot));
  }
  const grid: number = 64;
  let before: number = start;
  for (let i: number = 1; i <= grid; ++i) {
    const t: number = start + ((end - start) * i) / grid;
    if (inside(t))
      // A grid step that rounds away leaves no width to scale.
      return bracketedBisection(
        (at: number): boolean => !inside(at),
        before,
        t,
        Math.max(Number.MIN_VALUE, (t - before) * powBinary64(2, -47.5)),
      );
    before = t;
  }
  return end;
  };
}
