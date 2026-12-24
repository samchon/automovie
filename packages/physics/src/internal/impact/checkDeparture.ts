import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFinding } from "../findings/IFinding";
import type { IImpactBody } from "./IImpactBody";
import type { IMassCentre } from "./IMassCentre";
import { STILL } from "./STILL";
import { readMassCentre } from "./readMassCentre";
import { tellImpact } from "./tellImpact";

/**
 * Tell a wish that the arrival found for it does not give after all, or return `null`.
 *
 * The arrival was found from one touch alone. Whatever else touches or holds the struck
 * body may add its own push.
 *
 * @param needed Speed of the striking point before.
 * @param point Place of the touch, metres.
 * @param origin The common point of moments of the bodies, metres.
 */
export function checkDeparture(
  wanted: AutoMoviePhysicsImpact.IWanted,
  struck: IImpactBody,
  needed: Vector,
  point: Vector,
  origin: Vector,
): IFinding | null {
  const { linear, angular, centre }: IMassCentre = readMassCentre(
    struck,
    origin,
  );
  const speed: number = Math.max(
    V.length(needed),
    V.length(wanted.linear),
    V.length(linear),
  );
  const miss: number = V.distance(linear, wanted.linear);
  const goal: Vector = V.scale(wanted.angular ?? V.create(), Math3.radians(1));
  const turned: number = wanted.angular ? V.distance(angular, goal) : 0;
  const reach: number = V.distance(point, centre);
  const spin: number = Math.max(
    V.length(goal),
    V.length(angular),
    reach > 0 ? speed / reach : 0,
  );
  if (miss <= STILL * speed && turned <= STILL * spin) return null;
  return tellImpact(
    "missed",
    [linear.x, linear.y, linear.z],
    "A departure that the touch alone decides",
    `With the arrival that touch ${wanted.touch} needs, the body leaves ${miss.toPrecision(4)} m/s beside what was wanted, because of what else holds or touches it.`,
    "Let the body go before the touch, or ask for a departure that does not press it into what it rests on.",
  );
}
