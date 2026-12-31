import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { cantileverHingeStiffness } from "../beam-mechanics/cantileverHingeStiffness";
import { circularSecondMoment } from "../beam-mechanics/circularSecondMoment";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import type { IBeamResponse } from "./IBeamResponse";
import type { IWindFinding } from "./IWindFinding";
import { assumeWind } from "./assumeWind";
import { taperedTipCompliance } from "./taperedTipCompliance";
import { tellWind } from "./tellWind";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;

/**
 * Measure a tapered cantilever under a uniform transverse wind load and its one
 * damped mode, after Habel, Kusternig and Wimmer (2009), sections 4.1, 4.2 and
 * 5.2.
 *
 * What the beam states without a meaning is told, and so is a drag that it does not state. A
 * beam without a shape or a stiffness stands still. One without a mass or a damping has no
 * mode of its own and follows each gust at once.
 *
 * The load is spread evenly. Each part of a load turns the tip the same way, so the static slope
 * of the tip under an uneven one lies between those of an even load as weak as its weakest and as
 * strong as its strongest metre.
 *
 * The mode has the stiffness at the tip and the whole mass of the beam there. No deflection of the
 * tip takes less work than one by a force at the tip, and no part of a beam that swings in its first
 * mode moves further than the tip, so the rate `omega` is never above the first rate of the bare
 * beam. It is 0.49 of it for a cylinder, and less for a beam that thins towards its tip. Plates make
 * the true rate lower and nobody states their mass, so nothing bounds the rate of a beam whose
 * plates are not light beside it.
 *
 * @param air Kilograms per cubic metre of what flows past it.
 */
export function measureBeam(
  beam: AutoMoviePhysicsWind.IBeam,
  told: IWindFinding[],
  air: number = AIR_DENSITY,
): IBeamResponse {
  const { length, radius, tip, stiffness, density, damping } = beam;
  let bends: boolean = true;
  for (const [name, value, unit] of [
    ["length", length, "m"],
    ["radius", radius, "m"],
    ["tip", tip, "m"],
    ["stiffness", stiffness, "Pa"],
  ] as const)
    if (value <= 0) {
      bends = false;
      tell(name, value, unit, "a value above zero", "It stands still.");
    }
  let swings: boolean = true;
  for (const [name, value, unit] of [
    ["density", density, "kg/m³"],
    ["damping", damping, "1"],
  ] as const)
    if (value <= 0) {
      swings = false;
      tell(
        name,
        value,
        unit,
        "a value above zero",
        "It follows each gust at once.",
      );
    }
  let { area, drag: coefficient = DRAG } = beam;
  if (area < 0) {
    tell("area", area, "m²", "an area of zero or more", "It carries no plate.");
    area = 0;
  }
  if (coefficient < 0) {
    tell(
      "drag",
      coefficient,
      "1",
      "a coefficient of zero or more",
      `The coefficient ${DRAG} is taken.`,
    );
    coefficient = DRAG;
  }
  if (!bends)
    return { taper: 1, loadToSlope: 0, loadToTip: 0, omega: Infinity, damping: 1 };
  if (beam.drag === undefined)
    assumeWind(
      told, "beam", "beam.drag", DRAG,
      "the drag coefficient of the beam and its plates",
      `Nobody states how much the beam drags, so the coefficient ${DRAG} of a cylinder across the flow is assumed.`,
    );

  const taper: number = tip / radius;
  const rigidity: number = stiffness * circularSecondMoment(radius);
  // The drag acts across the mean projected area of the beam, and the declared area
  // of its plates is spread over the same span.
  const drag: number = 0.5 * air * coefficient * (radius + tip + area / length);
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
    // The hinge stiffness over the square of the length is the stiffness at the tip.
    omega: swings
      ? Math.sqrt(cantileverHingeStiffness({ length, radius, tip, stiffness }) / mass) / length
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
    tellWind(told, "beam", `beam.${name}`, value, unit, expected, taken);
  }
}

/**
 * Drag coefficient of a beam that states none, without a unit and so the same in every
 * system of units: a smooth circular cylinder across a flow at Reynolds numbers from 10³ to
 * 10⁵ (Munson, Okiishi, Huebsch & Rothmayer, Fundamentals of Fluid Mechanics, 7th ed.,
 * ch. 9, Fig. 9.21; Hoerner, Fluid-Dynamic Drag, 1965, ch. 3).
 */
const DRAG: number = 1;
