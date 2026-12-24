import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactMovement } from "./IImpactMovement";
import type { ISymmetricFactor } from "./ISymmetricFactor";
import { composeMass } from "./composeMass";
import { factorSymmetric } from "./factorSymmetric";
import { readFreedomRates } from "./readFreedomRates";
import { refuseImpact } from "./refuseImpact";

/**
 * Prepare a body for pushes: its unknown speeds and its factored mass matrix.
 *
 * A stiff freedom has no unknown speed. The links on both of its sides are one body
 * then, and the speed that they have against each other stays.
 *
 * @param index Number of the body in the request, for a refusal.
 * @param origin The common point of all moments, metres.
 */
export function prepareImpactBody(
  source: AutoMoviePhysicsImpact.IBody,
  index: number,
  origin: Vector,
): IAutoMovieStagingResult<IImpactBody> {
  const { links, freedoms, root } = source;
  const movements: readonly IImpactMovement[] = [
    ...(root === "answers"
      ? [0, 1, 2, 3, 4, 5].map((axis) => {
          const unit: Vector = V.create(axis % 3 === 0 ? 1 : 0, axis % 3 === 1 ? 1 : 0, axis % 3 === 2 ? 1 : 0);
          return {
            link: 0, last: links.length - 1, freedom: -1,
            turn: axis < 3 ? unit : V.create(), way: axis < 3 ? V.create() : unit,
          };
        })
      : []),
    ...freedoms.flatMap(({ link, last, turns, axis, place, state }, freedom) => (state === "stiff" ? [] : [{
      link, last, freedom,
      turn: turns ? axis : V.create(),
      way: turns ? V.cross(V.subtract(place, origin), axis) : axis,
    }])),
  ];

  const unknown: number = links.findIndex(
    ({ mass }, link) => mass === null && movements.some((one) => one.link <= link && link <= one.last),
  );
  if (unknown >= 0)
    return refuseImpact(
      "missing", [index, unknown], "The mass of each link that answers an impact",
      `Link ${unknown} of body ${index} has to answer the impact and has no mass.`,
      "State the mass of the link, or let this side go on as it was.",
    );
  const mass: ISymmetricFactor = factorSymmetric(composeMass(links, movements, origin), movements.length);
  if (mass.broken >= 0)
    return refuseImpact(
      "range", [index, movements[mass.broken].link], "A mass or an inertia behind each movement",
      `A movement of link ${movements[mass.broken].link} of body ${index} moves nothing that has mass, or no more than the movements before it.`,
      "Give the link a mass and an inertia, or make the joint stiff.",
    );
  return {
    success: true,
    value: {
      source, movements, mass, rates: readFreedomRates(source),
      push: new Float64Array(movements.length), change: new Float64Array(movements.length),
    },
  };
}
