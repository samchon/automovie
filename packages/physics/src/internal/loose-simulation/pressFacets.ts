import {
  AutoMovieGeometrySurfaceGapOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";

import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import type { ISurfaceFrontier } from "../clearance/ISurfaceFrontier";
import type { ISurfaceWitness } from "../clearance/ISurfaceWitness";
import { collectSurfaceFrontier } from "../clearance/collectSurfaceFrontier";
import { lowerSum } from "../clearance/lowerSum";
import { readSolidDistance } from "../clearance/readSolidDistance";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseLever } from "./ILooseLever";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseWall } from "./ILooseWall";
import { RISES } from "./RISES";
import { SERVES } from "./SERVES";
import { armOf } from "./armOf";
import { boundLooseLinks } from "./boundLooseLinks";
import { carryPlace } from "./carryPlace";
import { countsSliding } from "./countsSliding";
import { createFacetSolid } from "./createFacetSolid";
import { findBoxes } from "./findBoxes";
import { fitBoxTree } from "./fitBoxTree";
import { gatherPush } from "./gatherPush";
import { holdSlip } from "./holdSlip";
import { meshSweepCost } from "./meshSweepCost";
import { placeLooseLinks } from "./placeLooseLinks";
import type { preparePointTravel } from "./preparePointTravel";
import { pressDepth } from "./pressDepth";
import { pushLever } from "./pushLever";
import { readFacetRoom } from "./readFacetRoom";
import { readRoom } from "./readRoom";
import { upperLooseTravel } from "./upperLooseTravel";
import { wallOf } from "./wallOf";
import { weighLever } from "./weighLever";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;
const { fillSurfaceGapTriangle } = AutoMovieGeometrySurfaceGapOperations;

const NONE: Float64Array = new Float64Array(0);
const NO_LOOPS: Int32Array = new Int32Array(0);

/**
 * Keep the triangles of sheets and volumes out of the solids where these come in between the corners.
 *
 * A triangle pushes only by how much deeper it lies than its corners, so one that lies flat adds nothing and one
 * over an edge or on a thin rod is held there. Its friction counts by the way of this step alone.
 *
 * No place of a triangle is farther from its nearest corner than its longest edge by the root of 3. So one whose
 * corners are all known to be farther from the solid than that touches nothing, and its distance is not read. Nor is
 * it where the distance that was read at an earlier step tells so, by the way that the corners have gone since.
 *
 * @returns When walls are present, a check for a passage between contacts after projection has finished.
 * @reference Verlet, Computer experiments on classical fluids I, Physical Review 159, 1967: what was read as near
 *   serves for several steps.
 * @reference Jung, Ueber die kleinste Kugel, die eine räumliche Figur einschliesst, J. reine angew. Math. 123, 1901
 */
export function pressFacets(run: ILooseRun): ((
  begin: number, travel: number, path: () => ReturnType<typeof preparePointTravel>, budget: { left: number },
) => { facet: number; solid: number } | null) | undefined {
  const { one, meshes: { walls, solidTreeCache }, sweep, from, frames, radii, room, left, glues, touches, end } = run;
  const { solids, owners, meshes, distance: tolerance, props: { gravity } } = one;
  const { places, before, states, length, moved } = sweep;
  /** Metres that a triangle may lack to a solid and is still told. */
  const beyond: number = run.leans?.within ?? 0;
  if (walls.size === 0) return;
  const { solids: shapes } = run.meshes;
  if (shapes.every((shape) => shape === null)) return;
  const { work } = run.meshes;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const slow: number = 2 * weight * RISES * tolerance;
  const { facets } = meshes!;
  const placed = run.poses ?? placeLooseLinks(one, places, states, end);
  const around: Float64Array =
    run.solidBoxes ?? boundLooseLinks(one, places, states, end, placed, solids.length);
  const tree: IBoxTree = run.solidTree ?? fitBoxTree(solidTreeCache, around);
  const links = placed.subarray(0, 7 * solids.length);
  sweep.workspace?.doubles(7 * solids.length + 7 + 3 + 9 + 9 + 6 + 3 + 3 + 6);
  const poses: Float64Array = new Float64Array(7 * solids.length + 7);
  poses.set(links, 0);
  poses[7 * solids.length + 6] = 1;
  const stuck: ReadonlySet<number> | null =
    glues.some(({ solid }) => solid >= 0)
      ? new Set(
          glues.flatMap(({ point, solid }) =>
            solid < 0 ? [] : [point * solids.length + solid],
          ),
        )
      : null;
  const here: Float64Array = new Float64Array(3);
  const corners: Float64Array = new Float64Array(9);
  /** The corners in the axes of a solid. */
  const lies: Float64Array = new Float64Array(9);
  const box: Float64Array = new Float64Array(6);
  const weights: Float64Array = new Float64Array(3);
  const triSolid = createFacetSolid();
  const triCore = triSolid.corners;
  /** One place of a triangle, and the same as both ends of a line. */
  const spot: Float64Array = new Float64Array(3);
  const line: Float64Array = new Float64Array(6);
  const spotSolid: IClearanceSolid = {
    type: "convex",
    solid: triSolid.solid,
    corners: {
      count: 1,
      vertices: spot,
      faces: NONE,
      starts: Int32Array.of(0),
      loops: NO_LOOPS,
      edges: NONE,
      sides: NO_LOOPS,
      radius: 0,
      disc: null,
      centre: spot,
      reach: 0,
      axis: line,
      girth: 0,
      tolerance: 0,
    },
    spread: 0,
  };
  const surfaceOptions = {
    outsideProven: false,
    refineNear: false,
    frontier: undefined as ISurfaceFrontier | undefined,
    witness: undefined as ISurfaceWitness | undefined,
    tolerance,
  };
  let packedFacet: number = -1;
  const candidates: number[] = [];
  for (let facet: number = 0; 3 * facet < facets.length; ++facet) {
    sweep.workspace?.work.debit("operations");
    const start: number = 3 * facet;
    const full: number = Math.max(
      radii[facets[start]],
      radii[facets[start + 1]],
      radii[facets[start + 2]],
    );
    boundCorners(places, facets, start, upperSum(full, beyond), box);
    // The triangle stays put across candidate solids until a projection moves it.
    let reach: number | undefined;
    let way: number | undefined;
    let area: number | undefined;
    for (const solid of findBoxes(tree, around, box, 0, 0, undefined, undefined, candidates)) {
      sweep.workspace?.work.debit("operations");
      const whole: ILooseWall | undefined = walls.get(
        owners[facets[start]] * solids.length + solid,
      );
      const shape: IClearanceSolid | null = shapes[solid];
      if (!whole || whole.rule.kind === "passes" || !shape) continue;
      const { rigid, clearance } = solids[solid];
      const radius: number = Math.max(full, clearance);
      let apart: number = Infinity;
      let deepest: number = 0;
      let free: boolean = true;
      for (let corner: number = 0; corner < 3; ++corner) {
        const point: number = facets[start + corner];
        const slot: number = point * solids.length + solid;
        free &&=
          (stuck === null ||
          !stuck.has(slot)) && from.marks.get(slot)?.mark !== 2;
        // What is known is told of the ball around the point.
        const ball: number = one.radii[point]!;
        const known = readRoom(room, slot, links, solid, places, point, here);
        apart = Math.min(apart, lowerSum(known, Math.max(ball, clearance)));
        deepest = Math.max(deepest, left.get(slot) ?? 0);
        for (let axis: number = 0; axis < 3; ++axis) {
          lies[3 * corner + axis] = here[axis];
          if (reach === undefined) corners[3 * corner + axis] = places[3 * point + axis];
        }
      }
      if (!free) continue;
      // Jung's planar bound with the next binary64 above 1 / sqrt(3).
      reach ??= upperProduct(Math.max(
        upperLooseTravel(corners, 0, corners, 3),
        upperLooseTravel(corners, 0, corners, 6),
        upperLooseTravel(corners, 3, corners, 6),
      ), 0.5773502691896258);
      if (apart >= upperSum(upperSum(radius, reach), beyond)) continue;
      const own: number = facet * solids.length + solid;
      if (
        !goesOn(moved, rigid) &&
        readFacetRoom(room, own, lies) >= upperSum(upperSum(radius, -deepest), beyond)
      )
        continue;
      if (area === undefined) {
        const ux: number = corners[3] - corners[0];
        const uy: number = corners[4] - corners[1];
        const uz: number = corners[5] - corners[2];
        const vx: number = corners[6] - corners[0];
        const vy: number = corners[7] - corners[1];
        const vz: number = corners[8] - corners[2];
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        area = Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
      }
      if (area === 0) continue;
      if (way === undefined) {
        way = 0;
        for (let corner = 0; corner < 3; ++corner) {
          const at = 3 * facets[start + corner];
          way = Math.max(way, upperLooseTravel(places, at, before, at));
        }
      }
      // It is read as far as it may serve for the next steps too. When a triangle on a
      // static solid already rested within `radius`, tightening `within` to the push threshold
      // `radius - deepest` preserves exact pushes while pruning grazing surface triangles.
      let facetEntry: Float64Array | undefined = room.facets.get(own);
      const restingStatic: boolean =
        rigid < 0 && facetEntry !== undefined && facetEntry[0]! <= radius;
      const within: number = restingStatic
        ? upperSum(Math.max(0, upperSum(radius, -deepest)), beyond)
        : upperSum(radius, Math.max(beyond, Math.min(reach, upperProduct(SERVES, way))));
      if (packedFacet !== facet) {
        fillSurfaceGapTriangle(triCore, corners, 0, null, 0);
        packedFacet = facet;
      }
      // Only certify vertex-outside when rigid is stationary and room lower bound exceeds rounding.
      surfaceOptions.outsideProven =
        !goesOn(moved, rigid) &&
        apart > 4 * Number.EPSILON * (1 + Math.abs(apart)) + 1e-9 * (1 + reach);
      surfaceOptions.frontier = undefined;
      surfaceOptions.witness = undefined;
      if (room.frontiers && surfaceOptions.outsideProven && within > 0 &&
        rigid < 0 && shape.type === "surface" && shape.solid.kind === "mesh") {
        let witness: ISurfaceWitness | undefined = room.frontiers.get(own);
        if (witness?.tree !== shape.tree) {
          witness =
            { tree: shape.tree, triangle: -1, weights: new Float64Array(6) };
          room.frontiers.set(own, witness);
        }
        const margin: number = Math.max(radius, tolerance);
        const frontier: ISurfaceFrontier | undefined = collectSurfaceFrontier(
          shape.tree,
          lies,
          within,
          margin,
          witness.frontier,
          way < margin && within <= radius + margin,
          work,
        );
        if (frontier) witness.frontier = frontier;
        surfaceOptions.frontier = frontier;
        surfaceOptions.witness = witness;
      }
      const nearer: boolean = readSolidDistance(
        "apart",
        triSolid,
        7 * solids.length,
        shape,
        7 * solid,
        poses,
        within,
        work,
        surfaceOptions,
      );
      if (facetEntry === undefined) {
        facetEntry = new Float64Array(10);
        room.facets.set(own, facetEntry);
      }
      facetEntry[0] = nearer ? lowerSum(work.trial.near, -work.trial.under) : within;
      facetEntry.set(lies, 1);
      if (!nearer) continue;
      const { normal, pointA, pointB } = work.trial;
      const up: readonly [number, number, number] = [
        -normal.x,
        -normal.y,
        -normal.z,
      ];
      const at: readonly number[] = [pointB.x, pointB.y, pointB.z];
      const carried: readonly number[] = carryPlace(sweep, rigid, at);
      // Geometry measures the witness before separately rounding its world points.
      const witnessed = work.trial.distance;
      const depth: number = radius - witnessed + up[0] * carried[0] + up[1] * carried[1] + up[2] * carried[2] -
        deepest;
      const leans: boolean = run.leans !== undefined &&
        rigid < 0 &&
        depth > -beyond;
      if (depth <= 0 && !leans) continue;
      closestPointOnTriangle(
        pointA.x,
        pointA.y,
        pointA.z,
        corners[0],
        corners[1],
        corners[2],
        corners[3],
        corners[4],
        corners[5],
        corners[6],
        corners[7],
        corners[8],
        weights,
      );
      const wall: ILooseWall = wallOf(
        one,
        whole,
        facets[start + weights.indexOf(Math.max(...weights))],
      );
      const { rule } = wall;
      if (leans) {
        run.leans!.list.push({
          pair: own,
          points: [facets[start], facets[start + 1], facets[start + 2]],
          shares: [...weights],
          up,
          need: up[0] * at[0] + up[1] * at[1] + up[2] * at[2] + radius,
          gap: -depth,
          friction: rule.friction,
        });
        for (const lean of run.leans!.kept?.get(own) ?? []) {
          for (let axis: number = 0; axis < 3; ++axis)
            spot[axis] =
              lean.shares[0] * corners[axis] + lean.shares[1] * corners[3 +
              axis] + lean.shares[2] * corners[6 +
              axis];
          line.set(spot, 0);
          line.set(spot, 3);
          if (
            !readSolidDistance("apart", spotSolid, 7 * solids.length, shape, 7 * solid, poses, upperSum(radius, beyond), work)
          )
            continue;
          const { normal: { x, y, z }, pointB: { x: a, y: b, z: c } } = work.trial;
          const need: number = radius - x * a - y * b - z * c;
          run.leans!.list.push({
            ...lean,
            up: [-x, -y, -z],
            need,
            gap: -x * spot[0] - y * spot[1] - z * spot[2] - need,
            friction: rule.friction,
          });
        }
      }
      if (depth <= 0) continue;
      const lever: ILooseLever = {
        points: [facets[start], facets[start + 1], facets[start + 2]],
        shares: [...weights],
        rigid,
        arm: armOf(sweep, rigid, at),
        still: rule.still,
      };
      const light: number = weighLever(sweep, lever, up);
      const push: number = pressDepth(
        rule,
        from.give,
        area,
        depth,
        depth,
        light,
        length,
        tolerance,
        one.report,
      );
      pushLever(
        sweep,
        lever,
        up.map((value) => push * value),
      );
      // The next solid sees the corners after this projection and any slip.
      packedFacet = -1;
      reach = undefined;
      way = undefined;
      area = undefined;
      const rests: number = Math.max(0, depth - push * light);
      // How far both have gone over each other in this step.
      const [first, last] = frames[solid];
      const [x, y, z]: readonly number[] = turnInto(
        last,
        0,
        at[0] - last[0],
        at[1] - last[1],
        at[2] - last[2],
      );
      const stood: readonly number[] = readPoint(first, 0, { x, y, z });
      const slip: readonly number[] = [0, 1, 2].map(
        (axis) => [facets[start], facets[start + 1], facets[start + 2]].reduce((
          sum,
          point,
          k,
        ) => sum + weights[k] * (places[3 * point + axis] - before[3 * point + axis]), 0) - at[axis] + stood[axis] - carryPlace(sweep, rigid, at)[axis],
      );
      const slipRate: readonly number[] = slip.map((value) => value / length);
      const rise: number = slip[0] * up[0] + slip[1] * up[1] + slip[2] * up[2];
      const slides: boolean = countsSliding(rule, null, slipRate, up, slow);
      const { force: drag } = holdSlip(
        sweep,
        lever,
        slip.map((value, axis) => value - rise * up[axis]),
        (slides ? rule.sliding : rule.friction) * push,
      );
      gatherPush(touches, wall, {
        force: up.map((value, axis) => -push * value - drag[axis]),
        place: at,
        normal: up.map((value) => -value),
        approach: slipRate,
        depth: rule.give === null ? rests : 0,
        strikes: false,
      });
    }
  }

  // A triangle can pass entirely across a thin solid between two clear
  // endpoint queries. Use the accepted step's travel, after the remaining
  // projections. Reuse the triangle and workspace but never apply a force
  // or update the room from a diagnostic query.
  return (begin, travel, path, budget) => {
    if (travel === 0) return null;
    const motion = path();
    const initial = placeLooseLinks(one, from.places, from.rigids, begin);
    const boxes = boundLooseLinks(one, from.places, from.rigids, begin, initial, solids.length);
    const startTree = fitBoxTree(solidTreeCache, boxes);
    let final: Float64Array | undefined;
    for (let start: number = 0; start < facets.length; start += 3) {
      sweep.workspace?.work.debit("operations");
      const a: number = facets[start], b: number = facets[start + 1], c: number = facets[start + 2];
      const full: number = Math.max(radii[a], radii[b], radii[c]);
      // A separated pair may graze an edge without traversing the
      // solid's inner radius. Preserve the centre crossing of thin cloth.
      if (travel <= Math.min(full, tolerance)) continue;
      boundCorners(from.places, facets, start, upperSum(full, travel), box);
      for (const solid of findBoxes(startTree, boxes, box, 0, 0, undefined, undefined, candidates)) {
        sweep.workspace?.work.debit("operations");
        const wall = walls.get(owners[a] * solids.length + solid);
        const shape = shapes[solid];
        if (!shape || !wall || wall.rule.kind === "passes") continue;
        const radius: number = Math.max(full, solids[solid].clearance);
        const through: number = Math.min(radius, tolerance);
        if (travel <= through) continue;
        const chordAndBow: number = Math.max(
          motion.travel(solid, a), motion.travel(solid, b), motion.travel(solid, c),
        );
        const local: number = Math.min(travel, chordAndBow);
        if (local <= through) continue;
        if ([a, b, c].some((point) => from.marks.get(point * solids.length + solid)?.mark === 2)) continue;
        const open = { facet: start / 3, solid };
        // A point of the triangle moves by at most the maximum of the
        // corner bounds. An already established contact belongs to the
        // solver. For separated ends, use both lower gaps against the
        // relative chord and its departure in translating axes.
        const read = (points: Float64Array, links: Float64Array, limit: number): boolean => {
          budget.left -= meshSweepCost(0, 1, 0, 0);
          if (budget.left < 0) return false;
          work.trial.exhausted = false;
          poses.set(links.subarray(7 * solid, 7 * solid + 7), 7 * solid);
          for (let i: number = 0; i < 3; ++i) {
            const at: number = 3 * facets[start + i];
            corners.set(points.subarray(at, at + 3), 3 * i);
          }
          fillSurfaceGapTriangle(triCore, corners, 0, null, 0);
          return readSolidDistance("apart", triSolid, 7 * solids.length, shape, 7 * solid, poses, limit, work);
        };
        if (!read(from.places, initial, upperSum(local, radius))) {
          if (budget.left < 0 || work.trial.exhausted) return open;
          continue;
        }
        if (budget.left < 0 || work.trial.exhausted) return open;
        const gap: number = lowerSum(work.trial.near, -work.trial.under);
        const target: number = upperSum(radius, -through);
        if (upperSum(work.trial.far, work.trial.over) <= radius ||
            lowerSum(gap, -local) >= target) continue;
        final ??= placeLooseLinks(one, places, states, end);
        const limit: number = upperSum(radius, local);
        const close: boolean = read(places, final, limit);
        if (budget.left < 0 || work.trial.exhausted) return open;
        if (close && upperSum(work.trial.far, work.trial.over) <= radius) continue;
        const last: number = close ? lowerSum(work.trial.near, -work.trial.under) : limit;
        const bow: number = Math.max(motion.bow(solid, a), motion.bow(solid, b), motion.bow(solid, c));
        // At share u the start distance can fall by u L + B and the
        // end distance by (1-u) L + B. Their sum loses at most L + 2B.
        // The general travel bound need not bound the chord plus bow.
        const reach: number = upperSum(chordAndBow, bow);
        if (reach < Infinity && lowerSum(lowerSum(gap, -target), lowerSum(last, -target)) >= reach) continue;
        return open;
      }
    }
    return null;
  };
}

/** Whether something in this step has moved a rigid body on from where it was placed. */
function goesOn(moved: Float64Array, rigid: number): boolean {
  if (rigid < 0) return false;
  for (let k: number = 6 * rigid; k < 6 * rigid + 6; ++k)
    if (moved[k] !== 0) return true;
  return false;
}

/** Enclose three points in a box that is wider by some metres on every side. */
function boundCorners(
  places: Float64Array,
  facets: Uint32Array,
  start: number,
  wide: number,
  box: Float64Array,
): void {
  for (let axis: number = 0; axis < 3; ++axis) {
    const a: number = places[3 * facets[start] + axis];
    const b: number = places[3 * facets[start + 1] + axis];
    const c: number = places[3 * facets[start + 2] + axis];
    box[axis] = lowerSum(Math.min(a, b, c), -wide);
    box[3 + axis] = upperSum(Math.max(a, b, c), wide);
  }
}
