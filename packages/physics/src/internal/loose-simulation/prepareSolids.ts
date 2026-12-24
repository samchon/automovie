import { AutoMovieGeometrySpatialSearchOperations as Search, type AutoMovieGeometrySeparationOperations as Separation } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieStagingResult } from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { FRAME } from "../influence/FRAME";
import { readPoint } from "../influence/readPoint";
import { writeStillFrame } from "../influence/writeStillFrame";
import { CORNER } from "./CORNER";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseRigid } from "./ILooseRigid";
import type { ILooseSolid } from "./ILooseSolid";

/** A place that is no other one. What it holds is moved by the link. */
const HERE = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;

/** The solids with their measures and what a distance needs of everything. */
type IPrepared = Pick<ILooseCase, "links" | "solids" | "rigids">;

/** A solid before it is measured. */
type IGiven = Omit<ILooseSolid, "inner" | "sheet">;

/**
 * Prepare all distances of a request, and measure its solids.
 *
 * @param given The led solids, then those of rigid bodies.
 * @param bodies The rigid bodies without their reach.
 * @param points Radius of the matter of each point.
 * @param pieces Radius and length of each piece.
 */
export function prepareSolids(
  given: readonly IGiven[],
  bodies: readonly Omit<ILooseRigid, "reach">[],
  points: readonly number[],
  pieces: readonly (readonly [radius: number, length: number])[],
): IAutoMovieStagingResult<IPrepared> {
  function wrap(solid: IAutoMovieRigSolid): AutoMoviePhysicsClearancePreparing.ILink {
    return { parent: -1, line: null, solids: [solid] };
  }
  /** How far a body reaches that has no solid: the way at which its mass resists a turn. */
  function gyrates({ shape, mass }: Omit<ILooseRigid, "reach">): number {
    const read: Float64Array = new Float64Array(15);
    shape.read(-Infinity, read);
    return Math.sqrt((read[6] + read[7] + read[8]) / 2 / mass);
  }
  if (given.length === 0) return { success: true, value: { links: null, solids: [], rigids: bodies.map((one) => ({ ...one, reach: gyrates(one) })) } };

  // Against a surface of triangles each corner of the other solid is read by itself.
  let corners: number = 0;
  function isSurface({ solid: { kind } }: IGiven): boolean {
    return kind === "mesh" || kind === "terrain";
  }
  if (bodies.length > 0 && given.some(isSurface)) {
    const convex = AutoMoviePhysicsClearancePreparing.prepare({ links: given.filter((one) => !isSurface(one)).map(({ solid }) => wrap(solid)) });
    if (!convex.success) return convex;
    for (const [core] of convex.value.cores) corners = Math.max(corners, core?.count ?? 0);
  }
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...given.map(({ solid }) => wrap(solid)),
      ...points.map((radius) => wrap({ kind: "sphere", id: "point", material: "", transform: HERE, radius })),
      ...pieces.map(([radius, length]) => wrap({ kind: "capsule", id: "piece", material: "", transform: HERE, radius, halfLength: length / 2 })),
      ...Array.from({ length: corners }, () => wrap({ kind: "sphere", id: "corner", material: "", transform: HERE, radius: CORNER })),
    ],
  });
  if (!prepared.success) return prepared;
  const { balls, cores } = prepared.value;
  return {
    success: true,
    value: {
      links: prepared.value,
      solids: given.map((one, solid) => ({ ...one, inner: readInner(cores[solid][0]), sheet: bodies.length > 0 ? prepareSheet(one.solid) : null })),
      rigids: bodies.map((one, rigid) => {
        const read: Float64Array = new Float64Array(15);
        one.shape.read(-Infinity, read);
        const reaches: readonly number[] = given.flatMap(({ rigid: own }, solid) => (own !== rigid ? [] : [
          balls[4 * solid + 3] + Math.sqrt([0, 1, 2].reduce((sum, axis) => sum + (balls[4 * solid + axis] - read[axis]) ** 2, 0)),
        ]));
        return { ...one, reach: reaches.length > 0 ? Math.max(...reaches) : gyrates(one) };
      }),
    },
  };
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
    least = Math.min(least, faces[4 * face + 3] - faces[4 * face] * centre[0] - faces[4 * face + 1] * centre[1] - faces[4 * face + 2] * centre[2]);
  return least === Infinity ? radius : least + radius;
}
