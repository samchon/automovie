import type { PhysicalPlanarPolygon } from "../../physics/collision/PhysicalPlanarPolygon";
import type { PhysicalDisturbanceFollow } from "../../physics/dynamics/PhysicalDisturbanceFollow";
import type { PhysicalDisturbanceForm } from "../../physics/dynamics/PhysicalDisturbanceForm";
import type { PhysicalIcpPlannerTools } from "../../physics/solver/PhysicalIcpPlannerTools";
import { toPhysicalSupportSpanContactsLocal } from "../physical-support/toPhysicalSupportSpanContactsLocal";
import { planarPolygonCentroid } from "../planar-polygon/planarPolygonCentroid";
import type { IPhysicalDisturbanceFollowReentryEdge } from "./IPhysicalDisturbanceFollowReentryEdge";
import type { IPhysicalDisturbanceFollowReentryUnit } from "./IPhysicalDisturbanceFollowReentryUnit";
import { addPhysicalDisturbanceForm } from "./addPhysicalDisturbanceForm";
import { scaledPhysicalDisturbanceForm } from "./scaledPhysicalDisturbanceForm";

export function preparePhysicalDisturbanceFollowReentry(
  support: readonly PhysicalPlanarPolygon.IPoint[],
  omega: number,
): (
  form: PhysicalDisturbanceForm.IFormExp,
  held: PhysicalIcpPlannerTools.IFloor,
  d: PhysicalIcpPlannerTools.IFloor,
  split: readonly PhysicalDisturbanceFollow.IReentrySplitItem[],
) => number {
  const centre: PhysicalPlanarPolygon.IPoint = planarPolygonCentroid([
    ...support,
  ]);
  const edges: IPhysicalDisturbanceFollowReentryEdge[] = support.map(
    (
      a: PhysicalPlanarPolygon.IPoint,
      i: number,
    ): IPhysicalDisturbanceFollowReentryEdge => {
      const b: PhysicalPlanarPolygon.IPoint = support[(i + 1) % support.length]!;
      const x: number = b.x - a.x;
      const y: number = b.y - a.y;
      return {
        a,
        x,
        y,
        sign: x * (centre.y - a.y) - y * (centre.x - a.x) >= 0 ? 1 : -1,
      };
    },
  );
  return (
    form: PhysicalDisturbanceForm.IFormExp,
    held: PhysicalIcpPlannerTools.IFloor,
    d: PhysicalIcpPlannerTools.IFloor,
    split: readonly PhysicalDisturbanceFollow.IReentrySplitItem[],
  ): number => {
  // The gain operator of the split: K v = sum (1 + k_i) (v . u_i) u_i over
  // its unit directions, or (1 + k) v for a single gain.
    const units: IPhysicalDisturbanceFollowReentryUnit[] = split
    .filter((term) => Math.hypot(term.b.x, term.b.z) > 0)
    .map((term) => ({
      u: scaledPhysicalDisturbanceForm(term.b, 1 / Math.hypot(term.b.x, term.b.z)),
      k: 1 + term.gain,
    }));
    function gain(
      v: PhysicalIcpPlannerTools.IFloor,
    ): PhysicalIcpPlannerTools.IFloor {
      return split.length === 1 || units.length < 2
      ? scaledPhysicalDisturbanceForm(
          v,
          1 + (split[0]?.gain ?? 0),
        )
      : units.reduce(
          (
            sum: PhysicalIcpPlannerTools.IFloor,
            unit,
          ): PhysicalIcpPlannerTools.IFloor =>
            addPhysicalDisturbanceForm(
              sum,
              unit.u,
              unit.k * (v.x * unit.u.x + v.z * unit.u.z),
            ),
          { x: 0, z: 0 },
        );
    }
    const base: PhysicalIcpPlannerTools.IFloor = addPhysicalDisturbanceForm(
      form.q,
      gain(addPhysicalDisturbanceForm(held, form.q, -1)),
    );
    const slope: PhysicalIcpPlannerTools.IFloor = gain(
      addPhysicalDisturbanceForm(d, form.r, -1),
    );
    const b0: PhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
      base,
    );
    const b1: PhysicalPlanarPolygon.IPoint = toPhysicalSupportSpanContactsLocal(
      addPhysicalDisturbanceForm(base, slope),
    );
    const direction: PhysicalPlanarPolygon.IPoint = {
      x: b1.x - b0.x,
      y: b1.y - b0.y,
    };
    let lower: number = 1;
    let upper: number = Number.POSITIVE_INFINITY;
    for (const { a, x, y, sign } of edges) {
      const alpha: number = sign * (x * (b0.y - a.y) - y * (b0.x - a.x));
      const beta: number = sign * (x * direction.y - y * direction.x);
      if (beta > 0) lower = Math.max(lower, -alpha / beta);
      else if (beta < 0) upper = Math.min(upper, -alpha / beta);
    else if (alpha < 0) upper = Number.NEGATIVE_INFINITY;
    }
    if (lower > upper) return Number.POSITIVE_INFINITY;
    return form.start + Math.log(lower) / omega;
  };
}
