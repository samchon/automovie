import {
  AutoMovieGeometrySpatialSearchOperations as Search,
  type AutoMovieGeometrySeparationOperations as Separation,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IFindingReport } from "../findings/IFindingReport";
import { FRAME } from "../influence/FRAME";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { readMoveFrame } from "../influence/readMoveFrame";
import { readPoint } from "../influence/readPoint";
import { writeStillFrame } from "../influence/writeStillFrame";
import { CORNER } from "./CORNER";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseShift } from "./ILooseShift";
import type { ILooseSolid } from "./ILooseSolid";
import { createUpright } from "./createUpright";

/** A place that is no other one. What it holds is moved by the link. */
const HERE = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
} as const;

/**
 * Prepare all distances of a request, and measure its solids.
 *
 * Of a broken solid what can be read counts, and what is wrong with it is told.
 *
 * @param given The led solids, then those of rigid bodies.
 * @param bodies The rigid bodies without their reach.
 * @param shifts What moves inside them. A body then reaches as far as at any knot of these movements.
 * @param interval Seconds of the request.
 * @param points Radius of the matter of each point.
 * @param pieces Radius and length of each piece.
 */
export function prepareSolids(
  report: IFindingReport,
  given: readonly IGiven[],
  bodies: readonly Omit<ILooseRigid, "reach">[],
  shifts: readonly ILooseShift[],
  { start, end }: IAutoMovieMotionInterval,
  points: readonly number[],
  pieces: readonly (readonly [radius: number, length: number])[],
): IPrepared {
  /** How far a body reaches that has no solid: the way at which its mass resists a turn. */
  function gyrates({ shape, mass }: Omit<ILooseRigid, "reach">): number {
    const read: Float64Array = new Float64Array(15);
    shape.read(-Infinity, read);
    return Math.sqrt((read[6] + read[7] + read[8]) / 2 / mass);
  }
  const none: IPrepared = {
    links: null,
    solids: [],
    carriers: [],
    rigids: bodies.map((one) => ({ ...one, reach: gyrates(one) })),
  };
  if (given.length === 0) return none;

  const links: AutoMoviePhysicsClearancePreparing.IPrepared = report.take(
    prepareLinks(given, bodies.length > 0, points, pieces),
  );
  const { balls, cores } = links;
  return {
    links,
    carriers: given.map(({ mover }) => mover),
    solids: given.map(({ part, solid, material, rigid, shift }, index) => ({
      part,
      solid,
      material,
      rigid,
      shift,
      inner: readInner(cores[index][0] ?? null),
      sheet: bodies.length > 0
        ? prepareSheet(links.links[index].solids[0] ?? solid)
        : null,
    })),
    rigids: bodies.map((one, rigid) => {
      const knots: readonly number[] = shifts.flatMap((shift) => (shift.rigid === rigid ? listFrameSeconds(shift.move) : [])).filter(
        (second) => second > start && second < end,
      );
      const reaches: readonly number[] = [start, ...new Set(knots), end].flatMap(
        (second) => {
          const shape: Float64Array = new Float64Array(15);
          one.shape.read(second, shape);
          return given.flatMap(({ rigid: own, shift }, solid) => {
            if (own !== rigid) return [];
            const frame: Float64Array = createUpright();
            if (shift >= 0) readMoveFrame(shifts[shift].move, second, frame, 0);
            const middle: readonly number[] = readPoint(frame, 0, {
              x: balls[4 * solid],
              y: balls[4 * solid + 1],
              z: balls[4 * solid + 2],
            });
            return [
              balls[4 * solid + 3] + Math.sqrt([0, 1, 2].reduce((sum, axis) => sum + (middle[axis] - shape[axis]) ** 2, 0)),
            ];
          });
        },
      );
      return {
        ...one,
        reach: reaches.length > 0 ? Math.max(...reaches) : gyrates(one),
      };
    }),
  };
}

/** The solids with their measures and what a distance needs of everything. */
type IPrepared = Pick<ILooseCase, "links" | "solids" | "carriers" | "rigids">;

/** A solid before it is measured, with the number of the mover that leads it, or -1. */
type IGiven = Omit<ILooseSolid, "inner" | "sheet"> & { readonly mover: number };

/** What prepares distances. */
type IAnswer = IAutoMovieStagingResult<AutoMoviePhysicsClearancePreparing.IPrepared, AutoMoviePhysicsClearancePreparing.IPrepared>;

/**
 * Ask for the distances between solids, points, pieces and corners.
 *
 * @param rigid Whether solids move here. Against a surface of triangles each corner of the other
 *   solid is then read by itself.
 */
function prepareLinks(
  given: readonly IGiven[],
  rigid: boolean,
  points: readonly number[],
  pieces: readonly (readonly [radius: number, length: number])[],
): IAnswer {
  function wrap(
    solid: IAutoMovieRigSolid,
  ): AutoMoviePhysicsClearancePreparing.ILink {
    return { parent: -1, line: null, solids: [solid] };
  }
  function isSurface({ solid: { kind } }: IGiven): boolean {
    return kind === "mesh" || kind === "terrain";
  }
  let corners: number = 0;
  if (rigid && given.some(isSurface)) {
    const { cores } = AutoMoviePhysicsClearancePreparing.prepare({
      links: given.filter((one) => !isSurface(one)).map(({ solid }) =>
        wrap(solid),
      ),
    }).value;
    for (const [core] of cores) corners = Math.max(corners, core?.count ?? 0);
  }
  return AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...given.map(({ solid }) => wrap(solid)),
      ...points.map((radius) => wrap({ kind: "sphere", id: "point", material: "", transform: HERE, radius })),
      ...pieces.map(([radius, length]) => wrap({ kind: "capsule", id: "piece", material: "", transform: HERE, radius, halfLength: length / 2 })),
      ...Array.from({ length: corners }, () => wrap({ kind: "sphere", id: "corner", material: "", transform: HERE, radius: CORNER })),
    ],
  });
}

/** The triangles of an open surface in the frame of its link, or `null` for any other solid. */
function prepareSheet(solid: IAutoMovieRigSolid): Search.IRayHierarchy | null {
  if (solid.kind !== "mesh" || solid.closed) return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const placed: Float64Array = new Float64Array(solid.positions.length);
  for (let at: number = 0; at < placed.length; at += 3)
    placed.set(readPoint(frame, 0, { x: solid.positions[at], y: solid.positions[at + 1], z: solid.positions[at + 2] }), at);
  return Search.buildRayHierarchy(placed, solid.indices);
}

/** Metres from the middle of a solid to its nearest side, 0 for a surface. */
function readInner(core: Separation.ISeparationCore | null): number {
  if (!core) return 0;
  const { faces, starts, centre, radius } = core;
  let least: number = Infinity;
  for (let face: number = 0; face + 1 < starts.length; ++face)
    least =
      Math.min(least, faces[4 * face + 3] - faces[4 * face] * centre[0] - faces[4 * face + 1] * centre[1] - faces[4 * face + 2] * centre[2]);
  return least === Infinity ? radius : least + radius;
}
