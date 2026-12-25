import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IBranchBeam } from "./IBranchBeam";
import type { IWindFinding } from "./IWindFinding";
import { taperedTipCompliance } from "./taperedTipCompliance";
import { tellWind } from "./tellWind";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Measure a tapered cantilever under a uniform transverse wind load and its one
 * damped mode, after Habel, Kusternig and Wimmer (2009), sections 4.1, 4.2 and
 * 5.2.
 *
 * What the beam states without a meaning is told. A beam without a shape or a stiffness
 * stands still. One without a mass or a damping has no mode of its own and follows each
 * gust at once.
 *
 * @param air Kilograms per cubic metre of what flows past it.
 */
export function measureBranchBeam(
  beam: AutoMoviePhysicsWind.IBeam,
  errors: IWindFinding[],
  air: number = AIR_DENSITY,
): IBranchBeam {
  const { length, radius, tip, stiffness, density, damping } = beam;
  let bends: boolean = true;
  for (const [name, value, unit] of [
    ["length", length, "m"],
    ["radius", radius, "m"],
    ["tip", tip, "m"],
    ["stiffness", stiffness, "Pa"],
  ] as const)
    if (!(value > 0)) {
      bends = false;
      tell(name, value, unit, "a value above zero", "It stands still.");
    }
  let swings: boolean = true;
  for (const [name, value, unit] of [
    ["density", density, "kg/m³"],
    ["damping", damping, "1"],
  ] as const)
    if (!(value > 0)) {
      swings = false;
      tell(name, value, unit, "a value above zero", "It follows each gust at once.");
    }
  // Dimensionless default normal-flow drag coefficient C_D = 1 for a circular
  // cylinder / bluff rod in the subcritical Reynolds regime (10^3 <= Re <= 10^5;
  // Munson, Okiishi, Huebsch & Rothmayer, Fundamentals of Fluid Mechanics, 7th ed.,
  // ch. 9, Fig. 9.21; Hoerner, Fluid-Dynamic Drag, 1965, ch. 3). Invariant under
  // length, mass, and time unit rescaling.
  let { leaves, drag: coefficient = 1 } = beam;
  if (!(leaves >= 0)) {
    tell("leaves", leaves, "m²", "an area of zero or more", "It carries no leaves.");
    leaves = 0;
  }
  if (!(coefficient >= 0)) {
    tell("drag", coefficient, "1", "a coefficient of zero or more", "The coefficient 1 is taken.");
    coefficient = 1;
  }
  if (!bends)
    return { taper: 1, loadToSlope: 0, loadToTip: 0, omega: Infinity, damping: 1 };

  const taper: number = tip / radius;
  const rigidity: number = stiffness * Math.PI * powBinary64(radius, 4) / 4;
  // The drag acts across the mean projected bark area, and the declared leaf area
  // is spread over the same span.
  const drag: number = 0.5 * air * coefficient * (radius + tip + leaves / length);
  // One lumped mode, using the tapered beam's tip stiffness under a point load
  // and the frustum mass in Habel et al., equation 16.
  const mass: number = density * Math.PI * length * (radius * radius +
    radius * tip +
    tip * tip) /
    3;
  return {
    taper,
    loadToSlope: drag * powBinary64(length, 3) / (6 * rigidity),
    loadToTip: drag * powBinary64(length, 4) * taperedTipCompliance(taper) /
      (2 * rigidity),
    omega: swings
      ? Math.sqrt((3 * rigidity * taper) / (mass * powBinary64(length, 3)))
      : Infinity,
    damping: swings ? damping : 1,
  };

  function tell(
    name: string,
    value: number,
    unit: string,
    expected: string,
    taken: string,
  ): void {
    tellWind(errors, "branch", `branch.${name}`, value, unit, expected, taken);
  }
}
