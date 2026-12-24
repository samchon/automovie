import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";
import type { IAutoMovieResult } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IBranchBeam } from "./IBranchBeam";
import { taperedTipCompliance } from "./taperedTipCompliance";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Measure a tapered cantilever under a uniform transverse wind load and its one
 * damped mode, after Habel, Kusternig and Wimmer (2009), sections 4.1, 4.2 and
 * 5.2.
 *
 * @param air Kilograms per cubic metre of what flows past it.
 */
export function measureBranchBeam(
  beam: AutoMoviePhysicsWind.IBeam,
  air: number = AIR_DENSITY,
): IAutoMovieResult.ISuccess<IBranchBeam, never> | IKernelRefusal<"branch"> {
  const { length, radius, tip, stiffness, density, leaves, drag: coefficient = 1, damping } = beam;
  for (const [name, value, unit] of [
    ["length", length, "m"],
    ["radius", radius, "m"],
    ["tip", tip, "m"],
    ["stiffness", stiffness, "Pa"],
    ["density", density, "kg/m³"],
  ] as const)
    if (value <= 0)
      return refuseKernel(
        "branch", `branch.${name}`, value, "Use a positive value.", { unit, minimum: 0 },
      );
  if (leaves < 0)
    return refuseKernel(
      "branch", "branch.leaves", leaves, "Use a nonnegative leaf area.",
      { unit: "m²", minimum: 0 },
    );
  if (coefficient < 0)
    return refuseKernel(
      "branch", "branch.drag", coefficient, "Use a nonnegative drag coefficient.",
      { unit: "1", minimum: 0 },
    );
  if (damping <= 0 || damping >= 1)
    return refuseKernel(
      "branch", "branch.damping", damping, "Use a damping ratio strictly between 0 and 1.",
      { unit: "1", minimum: 0, maximum: 1 },
    );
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
    success: true,
    value: {
      taper,
      loadToSlope: drag * powBinary64(length, 3) / (6 * rigidity),
      loadToTip: drag * powBinary64(length, 4) * taperedTipCompliance(taper) /
        (2 * rigidity),
      omega: Math.sqrt((3 * rigidity * taper) / (mass * powBinary64(length, 3))),
      damping,
    },
  };
}
