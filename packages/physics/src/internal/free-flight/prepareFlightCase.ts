import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3, IAutoMovieWorkObserver } from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IClearanceReader } from "../clearance/IClearanceReader";
import { prepareClearanceReader } from "../clearance/prepareClearanceReader";
import type { IFindingReport } from "../findings/IFindingReport";
import { readInner } from "../loose-simulation/readInner";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightCase } from "./IFlightCase";
import { checkFlightTolerance } from "./checkFlightTolerance";
import { fillShape } from "./fillShape";
import { prepareFlightBody } from "./prepareFlightBody";
import { prepareFlightSurfaces } from "./prepareFlightSurfaces";
import { readEvenWeight } from "./readEvenWeight";
import { readFlightMass } from "./readFlightMass";

/** Share of a tolerance that each of at most five approximations may use. Half is left to others. */
const SHARE: number = 1 / 10;

/** Share by which numbers that are equal may differ through rounding. */
const ROUNDING: number = 1 / 1_073_741_824;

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
  { body: given, gravity, outside, tolerance, solids: declared }: Pick<
    AutoMoviePhysicsFlight.IProps,
    "body" | "gravity" | "outside" | "tolerance" | "solids"
  >,
  from: number,
  to: number,
  work?: IAutoMovieWorkObserver,
  allocate?: (length: number) => Float64Array,
): IFlightCase {
  const { near, degrees } = checkFlightTolerance(report, tolerance);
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

  /** Whether a solid does something to the body that it meets. */
  const acts = ({ response, resists }: AutoMoviePhysicsFlight.ISolid): boolean =>
    response !== null || (resists ?? 0) > 0;
  const { mass, need: needMass } = readFlightMass(report, given, outside !== null || solids.some(acts));
  const { shape, assumed } = fillShape(report, given, mass, from);
  const need = (what: "mass" | "inertia"): void => {
    if (what === "mass") needMass();
    else if (assumed)
      report.tell("missing", [given.body, shape[0].inertia[0]], "an inertia about each axis", `Body ${given.body} has no inertia about some axis. It turns like an even ball with ${shape[0].inertia[0]} kg m².`, "Give the body a solid with a volume, or state its inertia.");
  };

  if (outside) need("mass");
  const even: IAutoMovieVector3 | null = outside && readEvenWeight(gravity, outside, mass, from, to);
  // A field can change the rate of fall, but the requested height is measured against the weight.
  let fall: IAutoMovieVector3 | undefined;
  if (even) {
    const weight: number = AutoMovieGeometryVector3.length(gravity);
    const down: IAutoMovieVector3 = weight === 0 ? gravity : AutoMovieGeometryVector3.scale(gravity, 1 / weight);
    fall = AutoMovieGeometryVector3.scale(down, Math.max(0, AutoMovieGeometryVector3.dot(even, down)));
  }

  const body: IFlightBody = prepareFlightBody({ shape });
  const [only] = given.solids;
  const [{ centre, inertia }] = shape;
  const [xx, yy, zz, yz, zx, xy] = inertia;
  const round: boolean = body.firm && given.solids.length === 1 && only.kind === "sphere"
    && AutoMovieGeometryVector3.distance(only.transform.position, centre) <= ROUNDING * only.radius;
  const greatest: number = Math.max(xx, yy, zz);
  const { links, read } = prepareLinks(report, given, solids);
  const meets: number[] = [];
  for (let solid: number = 0; solid < solids.length; ++solid)
    if (read[solid] && acts(solids[solid]!))
      meets.push(solid);
  // Keep the original link numbers and findings, but gather only active pairs.
  const selected: Set<number> | undefined =
    meets.length > 0 && meets.length < solids.length ? new Set([0]) : undefined;
  if (selected) for (const solid of meets) selected.add(solid + 1);
  const gapReader: IClearanceReader | null =
    links !== null && meets.length > 0 ? prepareClearanceReader(links, selected) : null;
  let gapPlaces: Float64Array | null = null;
  if (gapReader !== null) {
    const length = 7 * (solids.length + 1);
    gapPlaces = allocate ? allocate(length) : new Float64Array(length);
  }
  let thick = near;
  if (links && meets.length > 0)
    for (const core of links.cores[0]!) thick = Math.max(thick, readInner(core));
  let prepared: Map<number, AutoMovieGeometrySurfaceGapOperations.ISurfaceGapBody | null> | undefined;
  return {
    report,
    work,
    number: given.body,
    body,
    mass,
    need,
    gravity: even ?? gravity,
    fall,
    outside: even ? null : outside,
    solids,
    links,
    gapReader,
    gapPlaces,
    surfaces: prepareFlightSurfaces(links),
    convex: (solid) => {
      const own = links?.links[solid + 1]?.solids[0];
      if (!own || own.kind === "terrain" || own.kind === "mesh") return null;
      prepared ??= new Map();
      const known = prepared.get(solid);
      if (known !== undefined) return known;
      const surface = AutoMovieGeometrySurfaceGapOperations.prepareSurfaceGap(own).value;
      prepared.set(solid, surface);
      return surface;
    },
    meets,
    ball: round && only.kind === "sphere" ? only.radius : null,
    thick,
    equal: body.firm && [greatest - xx, greatest - yy, greatest - zz, Math.abs(yz), Math.abs(zx), Math.abs(xy)].every((
      one,
    ) => one <= ROUNDING * greatest),
    distance: SHARE * near,
    angle: SHARE * AutoMovieGeometryMath.radians(degrees),
    near,
    close: AutoMovieGeometryMath.radians(degrees),
    time: tolerance.time,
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
