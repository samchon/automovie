import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { refuseInfluence } from "../influence/refuseInfluence";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightCase } from "./IFlightCase";
import { STATE } from "./STATE";
import { prepareFlightBody } from "./prepareFlightBody";

/** Share of a tolerance that each of at most five approximations may use. Half is left to others. */
const SHARE: number = 1 / 10;

/** Share by which numbers that are equal may differ through rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

/**
 * Prepare what a flight needs beside its begin, or tell what is missing.
 *
 * Forces that depend neither on place nor on speed, and that do not change over the time,
 * are one more weight. The flight is then a formula as without them.
 *
 * @param from First second of the flight.
 * @param to Last second.
 */
export function prepareFlightCase(
  producer: string,
  { body: given, gravity, outside, tolerance, solids }: Pick<AutoMoviePhysicsFlight.IProps, "body" | "gravity" | "outside" | "tolerance" | "solids">,
  from: number,
  to: number,
): IAutoMovieStagingResult<IFlightCase> {
  const { mass, shape } = given;
  if (shape.length === 0 || shape.some(({ second }, entry) => entry > 0 && second <= shape[entry - 1].second))
    return refuseInfluence(producer, "range", shape.map(({ second }) => second), "one entry or more at rising seconds", `The mass of body ${given.body} is not given at rising seconds.`, "Give at least one entry, and order them by their second.");
  if (outside && !(mass !== null && mass > 0))
    return refuseInfluence(producer, "missing", mass === null ? given.body : [given.body, mass], "a mass above 0 kilograms", `Forces beside the weight act on body ${given.body}, whose mass is ${mass === null ? "not known" : `${mass} kilograms`}.`, "Give the body a mass, or its material a density.");

  const body: IFlightBody = prepareFlightBody(given);
  let weight: IAutoMovieVector3 = gravity;
  let reader: IFlightCase["outside"] = outside;
  if (outside && outside.even && !outside.jumps.some((second) => second > from && second < to)) {
    const state: Float64Array = new Float64Array(STATE);
    const force: Float64Array = new Float64Array(6);
    state[6] = 1;
    outside.read(from, state, force);
    weight = Vector.addScaled(gravity, { x: force[0], y: force[1], z: force[2] }, 1 / mass!);
    reader = null;
  }

  const [only] = given.solids;
  const [{ centre, inertia }] = shape;
  const [xx, yy, zz, yz, zx, xy] = inertia;
  const round: boolean = body.firm && given.solids.length === 1 && only.kind === "sphere"
    && Vector.distance(only.transform.position, centre) <= ROUNDING * only.radius;
  const greatest: number = Math.max(xx, yy, zz);
  let links: AutoMoviePhysicsClearancePreparing.IPrepared | null = null;
  if (solids.length > 0) {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [given.solids, ...solids.map(({ solid }) => [solid])].map((own) => ({ parent: -1, line: null, solids: own })),
    });
    if (!prepared.success) return prepared;
    links = prepared.value;
  }
  return {
    success: true,
    value: {
      number: given.body, body, gravity: weight, outside: reader, solids, links,
      ball: round && only.kind === "sphere" ? only.radius : null,
      equal: body.firm && [greatest - xx, greatest - yy, greatest - zz, Math.abs(yz), Math.abs(zx), Math.abs(xy)].every((one) => one <= ROUNDING * greatest),
      distance: SHARE * tolerance.distance, angle: SHARE * Math3.radians(tolerance.angle),
      near: tolerance.distance, close: Math3.radians(tolerance.angle),
    },
  };
}
