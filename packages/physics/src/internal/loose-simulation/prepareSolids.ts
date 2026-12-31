import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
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
import { readInner } from "./readInner";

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
  if (given.length === 0)
    return {
      links: null,
      solids: [],
      carriers: [],
      rigids: bodies.map((one) => ({ ...one, reach: gyrates(one) })),
    };

  const links: AutoMoviePhysicsClearancePreparing.IPrepared = prepareLinks(
    report,
    given,
    bodies.length > 0,
    points,
    pieces,
  );
  const { balls, cores } = links;
  // Group solids and shifts by rigid once before computing reaches.
  const solidsByRigid: { readonly solid: number; readonly shift: number }[][] = Array.from(
    { length: bodies.length },
    () => [],
  );
  for (let solid: number = 0; solid < given.length; ++solid) {
    const { rigid: own, shift } = given[solid]!;
    if (own >= 0 && links.links[solid]!.solids.length > 0)
      solidsByRigid[own]!.push({ solid, shift });
  }
  const shiftsByRigid: ILooseShift[][] = Array.from({ length: bodies.length }, () => []);
  for (let i: number = 0; i < shifts.length; ++i) {
    const s: ILooseShift = shifts[i]!;
    if (s.rigid >= 0) shiftsByRigid[s.rigid]!.push(s);
  }
  const shapeBuf: Float64Array = new Float64Array(15);
  let frame: Float64Array | undefined;
  let values: Float64Array | undefined;
  let rates: Float64Array | undefined;
  return {
    links,
    carriers: given.map(({ mover }) => mover),
    solids: given.map(
      ({ part, solid, material, clearance, rigid, shift }, index) => ({
        part,
        solid,
        material,
        clearance,
        rigid,
        shift,
        inner: readInner(cores[index][0] ?? null),
        sheet: bodies.length > 0 && links.links[index]!.solids.length > 0
          ? prepareSheet(links.links[index]!.solids[0]!)
          : null,
      }),
    ),
    rigids: bodies.map((one, rigid) => {
      const ownSolids = solidsByRigid[rigid]!;
      if (ownSolids.length === 0) return { ...one, reach: gyrates(one) };
      const knots: readonly number[] = shiftsByRigid[rigid]!.flatMap(
        (shift) => listFrameSeconds(shift.move, start, end),
      ).filter((second) => second > start && second < end);
      const seconds: readonly number[] = [start, ...new Set(knots), end];
      let maxReach: number = 0;
      for (let si: number = 0; si < seconds.length; ++si) {
        const second: number = seconds[si]!;
        one.shape.read(second, shapeBuf);
        let lastShift: number = -1;
        for (let oi: number = 0; oi < ownSolids.length; ++oi) {
          const { solid, shift } = ownSolids[oi]!;
          let x = balls[4 * solid]!;
          let y = balls[4 * solid + 1]!;
          let z = balls[4 * solid + 2]!;
          if (shift >= 0) {
            frame ??= new Float64Array(FRAME);
            if (lastShift !== shift) {
              readMoveFrame(
                shifts[shift]!.move, second, frame, 0, "right",
                values ??= new Float64Array(7), rates ??= new Float64Array(7),
              );
              lastShift = shift;
            }
            [x, y, z] = readPoint(frame, 0, { x, y, z });
          }
          const reach = upperSum(balls[4 * solid + 3]!, upperHypot3(
            x - shapeBuf[0]!, y - shapeBuf[1]!, z - shapeBuf[2]!,
          ));
          if (reach > maxReach) maxReach = reach;
        }
      }
      return { ...one, reach: maxReach };
    }),
  };
}

/** The solids with their measures and what a distance needs of everything. */
type IPrepared = Pick<ILooseCase, "links" | "solids" | "carriers" | "rigids">;

/** A solid before it is measured, with the number of the mover that leads it, or -1. */
type IGiven = Omit<ILooseSolid, "inner" | "sheet"> & { readonly mover: number };

/**
 * Ask for the distances between solids, points, pieces and corners.
 *
 * @param rigid Whether solids move here. Against a surface of triangles each corner of the other
 *   solid is then read by itself.
 */
function prepareLinks(
  report: IFindingReport,
  given: readonly IGiven[],
  rigid: boolean,
  points: readonly number[],
  pieces: readonly (readonly [radius: number, length: number])[],
): AutoMoviePhysicsClearancePreparing.IPrepared {
  function wrap(
    solid: IAutoMovieRigSolid,
  ): AutoMoviePhysicsClearancePreparing.ILink {
    return { parent: -1, line: null, solids: [solid] };
  }
  function isSurface({ solid: { kind } }: IGiven): boolean {
    return kind === "mesh" || kind === "terrain";
  }
  const byRadius = new Map<number, AutoMoviePhysicsClearancePreparing.ILink>();
  const prepared = report.take(AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...given.map(({ solid }) => wrap(solid)),
      ...points.map((radius) => {
        const known = byRadius.get(radius);
        if (known) return known;
        const point = wrap({ kind: "sphere", id: "point", material: "", transform: HERE, radius });
        byRadius.set(radius, point);
        return point;
      }),
      ...pieces.map(([radius, length]) => wrap({ kind: "capsule", id: "piece", material: "", transform: HERE, radius, halfLength: length / 2 })),
    ],
  }));
  if (!rigid || !given.some(isSurface)) return prepared;
  let corners: number = 0;
  for (const [index, one] of given.entries())
    if (!isSurface(one))
      corners = Math.max(corners, prepared.cores[index]![0]?.count ?? 0);
  if (corners === 0) return prepared;
  const corner = wrap({
    kind: "sphere",
    id: "corner",
    material: "",
    transform: HERE,
    radius: CORNER,
  });
  const extra = report.take(
    AutoMoviePhysicsClearancePreparing.prepare({
      links: Array.from({ length: corners }, () => corner),
    }),
  );
  return AutoMoviePhysicsClearancePreparing.join({ parts: [prepared, extra] });
}

/** The triangles of an open surface in the frame of its link, or `null` for any other solid. */
function prepareSheet(solid: IAutoMovieRigSolid): AutoMovieGeometrySpatialSearchOperations.IRayHierarchy | null {
  if (solid.kind !== "mesh" || solid.closed) return null;
  const frame: Float64Array = new Float64Array(FRAME);
  writeStillFrame(solid.transform, frame, 0);
  const placed: Float64Array = new Float64Array(solid.positions.length);
  for (let at: number = 0; at < placed.length; at += 3)
    placed.set(readPoint(frame, 0, { x: solid.positions[at], y: solid.positions[at + 1], z: solid.positions[at + 2] }), at);
  return AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(placed, solid.indices);
}
