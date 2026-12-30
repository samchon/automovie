import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IClearanceReader } from "../clearance/IClearanceReader";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import { assumeMass } from "../influence/assumeMass";
import { readInner } from "../loose-simulation/readInner";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightCase } from "./IFlightCase";
import { STATE } from "./STATE";
import { checkShapeTimes } from "./checkShapeTimes";
import { fillShape } from "./fillShape";
import { prepareFlightBody } from "./prepareFlightBody";

/** Share of a tolerance that each of at most five approximations may use. Half is left to others. */
const SHARE: number = 1 / 10;

/** Share by which numbers that are equal may differ through rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

/** Metres and degrees that count as met when the request admits none. A guess, which the finding names. */
const [NEAR, CLOSE]: readonly [number, number] = [0.001, 0.1];

type Inputs = Pick<AutoMoviePhysicsFlight.IProps, "body" | "gravity" | "outside" | "tolerance" | "solids">;

/**
 * Prepare what a flight needs beside its begin.
 *
 * What nobody stated of the body is assumed, and told once something uses it. A flight
 * under weight alone uses no mass, and one that does not turn no inertia.
 *
 * Forces that depend neither on place nor on speed, and that do not change over the time,
 * are one more weight. The flight is then a formula as without them.
 *
 * @param from First second of the flight.
 * @param to Last second.
 */
export function prepareFlightCase(
  report: IFindingReport,
  inputs: Inputs,
  from: number,
  to: number,
): IFlightCase;
/** A stated arrival or height needs only validated timing inputs and effective gravity. */
export function prepareFlightCase(
  report: IFindingReport,
  inputs: Inputs,
  from: number,
  to: number,
  timingOnly: true,
): IAutoMovieVector3;
export function prepareFlightCase(
  report: IFindingReport,
  { body: given, gravity, outside, tolerance, solids: declared }: Inputs,
  from: number,
  to: number,
  timingOnly: boolean = false,
): IFlightCase | IAutoMovieVector3 {
  const near: number = tolerance.distance > 0 ? tolerance.distance : NEAR;
  const degrees: number = tolerance.angle > 0 ? tolerance.angle : CLOSE;
  if (near !== tolerance.distance || degrees !== tolerance.angle)
    report.tell("range", [tolerance.distance, tolerance.angle], "tolerances above 0", `Without an error that counts as met no search ends. ${near} metres and ${degrees} degrees are taken.`, "Give a distance and an angle above 0.");

  const solids: readonly AutoMoviePhysicsFlight.ISolid[] = declared.map(
    (one, solid) => {
      const { response } = one;
      if (
        !response || response === "sticks" || response.sliding === undefined || response.sliding <= response.friction
      )
        return one;
      const { friction, sliding } = response;
      report.tell(
        "conflict",
        [solid, friction, sliding],
        "a friction in motion that is not above that at rest",
        `Solid ${solid} meets body ${given.body} with a friction of ${friction} at rest and of ${sliding} in motion, so it would let go and hold in turns. ${friction} counts for both.`,
        "Give the friction in motion a number that is at most that at rest.",
      );
      return { ...one, response: { ...response, sliding: friction } };
    },
  );

  if (timingOnly) {
    checkShapeTimes(report, given.body, given.shape);
    if (!outside) return gravity;
  }
  const known: boolean = given.mass !== null && given.mass > 0;
  const mass: number = known ? given.mass! : assumeMass(given.solids);
  const { shape, assumed } = timingOnly
    ? { shape: given.shape, assumed: false }
    : fillShape(report, given, mass, from);
  const need = (what: "mass" | "inertia"): void => {
    if (what === "mass" ? known : !assumed) return;
    if (what === "mass")
      report.tell("missing", given.mass === null ? [given.body, mass] : [given.body, given.mass, mass], "a mass above 0 kilograms", `The mass of body ${given.body} is not known. ${mass} kilograms are assumed.`, "Give the body a mass, or its material a density.");
    else
      report.tell("missing", [given.body, shape[0].inertia[0]], "an inertia about each axis", `Body ${given.body} has no inertia about some axis. It turns like an even ball with ${shape[0].inertia[0]} kg m².`, "Give the body a solid with a volume, or state its inertia.");
  };

  let weight: IAutoMovieVector3 = gravity;
  let reader: IFlightCase["outside"] = outside;
  if (outside) need("mass");
  if (
    outside &&
    outside.even &&
    outside.limits.length === 0 &&
    !outside.jumps.some((
    second,
  ) => second > from && second < to)
  ) {
    const state: Float64Array = new Float64Array(STATE);
    const force: Float64Array = new Float64Array(6);
    state[6] = 1;
    outside.read(from, state, force);
    weight =
      Vector.addScaled(gravity, { x: force[0], y: force[1], z: force[2] }, 1 / mass);
    reader = null;
  }

  if (timingOnly) return weight;
  const body: IFlightBody = prepareFlightBody({ shape });
  const [only] = given.solids;
  const [{ centre, inertia }] = shape;
  const [xx, yy, zz, yz, zx, xy] = inertia;
  const round: boolean = body.firm && given.solids.length === 1 && only.kind === "sphere"
    && Vector.distance(only.transform.position, centre) <= ROUNDING * only.radius;
  const greatest: number = Math.max(xx, yy, zz);
  const { links, read } = prepareLinks(report, given, solids);
  const meets: number[] = [];
  for (let solid: number = 0; solid < solids.length; ++solid)
    if (read[solid] && (solids[solid]!.response !== null || (solids[solid]!.resists ?? 0) > 0))
      meets.push(solid);
  // Keep the original link numbers and findings, but gather only active pairs.
  const selected: Set<number> | undefined =
    meets.length > 0 && meets.length < solids.length ? new Set([0]) : undefined;
  if (selected) for (const solid of meets) selected.add(solid + 1);
  const gapReader: IClearanceReader | null =
    links !== null && meets.length > 0 ? prepareClearanceReader(links, selected) : null;
  let gapPlaces: Float64Array | null = null;
  if (gapReader !== null) {
    gapPlaces = new Float64Array(7 * (solids.length + 1));
  }
  let thick = near;
  if (links && meets.length > 0)
    for (const core of links.cores[0]!) thick = Math.max(thick, readInner(core));
  return {
    report,
    number: given.body,
    body,
    mass,
    need,
    gravity: weight,
    outside: reader,
    solids,
    links,
    gapReader,
    gapPlaces,
    meets,
    ball: round && only.kind === "sphere" ? only.radius : null,
    thick,
    equal: body.firm && [greatest - xx, greatest - yy, greatest - zz, Math.abs(yz), Math.abs(zx), Math.abs(xy)].every((
      one,
    ) => one <= ROUNDING * greatest),
    distance: SHARE * near,
    angle: SHARE * Math3.radians(degrees),
    near,
    close: Math3.radians(degrees),
  };
}

/** Prepare the distances between the body and each solid. A solid without a face is left out. */
function prepareLinks(
  report: IFindingReport,
  { body, solids: own }: AutoMoviePhysicsFlight.IBody,
  solids: readonly AutoMoviePhysicsFlight.ISolid[],
): { readonly links: IFlightCase["links"]; readonly read: readonly boolean[] } {
  if (own.length === 0 || solids.length === 0)
    return { links: null, read: solids.map(() => false) };
  const links: AutoMoviePhysicsClearancePreparing.IPrepared = report.take(
    AutoMoviePhysicsClearancePreparing.prepare({
      links: [own, ...solids.map(({ solid }) => [solid])].map((one) => ({
        parent: -1,
        line: null,
        solids: one,
      })),
    }),
  );
  const [moved, ...others] = links.links;
  const read: readonly boolean[] = others.map(
    (other) => moved.solids.length > 0 && other.solids.length > 0,
  );
  const lost: readonly number[] = [...solids.keys()].filter(
    (solid) => !read[solid],
  );
  if (lost.length > 0)
    report.tell("missing", [body, ...lost], "solids with a face", `Between body ${body} and solid ${lost.join(", ")} one side has no triangle with an area, so there is nothing that could be met. The body is assumed to go through.`, "Give both sides a surface.");
  return { links, read };
}
