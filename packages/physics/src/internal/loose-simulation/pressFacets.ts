import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";

import type { IClearanceSolid } from "../clearance/IClearanceSolid";
import { packTriangle } from "../clearance/packTriangle";
import { readSolidDistance } from "../clearance/readSolidDistance";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { IBoxTree } from "./IBoxTree";
import type { ILooseLever } from "./ILooseLever";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseWall } from "./ILooseWall";
import { armOf } from "./armOf";
import { boundLooseLinks } from "./boundLooseLinks";
import { boundPoints } from "./boundPoints";
import { buildBoxTree } from "./buildBoxTree";
import { carryPlace } from "./carryPlace";
import { findBoxes } from "./findBoxes";
import { gatherPush } from "./gatherPush";
import { holdSlip } from "./holdSlip";
import { placeLooseLinks } from "./placeLooseLinks";
import { pressDepth } from "./pressDepth";
import { pushLever } from "./pushLever";
import { readRoom } from "./readRoom";
import { wallOf } from "./wallOf";
import { weighLever } from "./weighLever";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/** What a triangle is called where a solid has a name. Only its corners count. */
const TRIANGLE = {
  kind: "sphere",
  id: "facet",
  material: "",
  transform: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  radius: 0,
} as const;

/**
 * Keep the triangles of sheets and volumes out of the solids where these come in between the corners.
 *
 * A triangle pushes only by how much deeper it lies than its corners, so one that lies flat adds nothing and one
 * over an edge or on a thin rod is held there. Its friction counts by the way of this step alone.
 *
 * No place of a triangle is farther from its nearest corner than its longest edge by the root of 3. So one whose
 * corners are all known to be farther from the solid than that touches nothing, and its distance is not read.
 *
 * @reference Jung, Ueber die kleinste Kugel, die eine räumliche Figur einschliesst, J. reine angew. Math. 123, 1901
 */
export function pressFacets(run: ILooseRun): void {
  const { one, meshes: { walls, solids: shapes, work }, sweep, from, frames, radii, room, left, glues, touches, end } = run;
  const { solids, owners, meshes, links: declared } = one;
  const { places, before, states, length } = sweep;
  if (walls.size === 0 || shapes.every((shape) => shape === null)) return;
  const facets: readonly Uint32Array[] = Array.from(
    { length: meshes!.facets.length / 3 },
    (_, facet) => meshes!.facets.subarray(3 * facet, 3 * facet + 3),
  );
  const wide: Float64Array = boundPoints(
    [places],
    facets,
    facets.map((corners) =>
      Math.max(radii[corners[0]], radii[corners[1]], radii[corners[2]]),
    ),
  );
  const around: Float64Array = boundLooseLinks(one, places, states, end).subarray(
    0,
    6 * solids.length,
  );
  const tree: IBoxTree = buildBoxTree(around);
  const links: Float64Array = placeLooseLinks(one, places, states, end).subarray(
    0,
    7 * solids.length,
  );
  const poses: Float64Array = Float64Array.of(...links, 0, 0, 0, 0, 0, 0, 1);
  const stuck: ReadonlySet<number> = new Set(
    glues.flatMap(({ point, solid }) => (solid < 0
      ? []
      : [point * solids.length + solid])),
  );
  const here: Float64Array = new Float64Array(3);
  const corners: Float64Array = new Float64Array(9);
  const weights: Float64Array = new Float64Array(3);
  for (const [facet, points] of facets.entries())
    for (const solid of findBoxes(tree, around, wide, facet)) {
      const whole: ILooseWall | undefined = walls.get(
        owners[points[0]] * solids.length + solid,
      );
      const shape: IClearanceSolid | null = shapes[solid];
      const slots: readonly number[] = [...points].map(
        (point) => point * solids.length + solid,
      );
      if (
        !whole ||
        whole.rule.kind === "passes" ||
        !shape ||
        slots.some((slot) => stuck.has(slot) || from.marks[slot] === 2)
      )
        continue;
      for (let corner: number = 0; corner < 3; ++corner)
        for (
        let axis: number = 0;
        axis < 3;
        ++axis
      )
        corners[3 * corner +
        axis] = places[3 * points[corner] +
        axis];
      const [u, v]: readonly (readonly number[])[] = [3, 6].map((to) => [
        corners[to] - corners[0],
        corners[to + 1] - corners[1],
        corners[to + 2] - corners[2],
      ]);
      const area: number = Math.sqrt((u[1] * v[2] - u[2] * v[1]) ** 2 + (u[2] * v[0] - u[0] * v[2]) ** 2 + (u[0] * v[1] - u[1] * v[0]) ** 2) /
        2;
      if (!(area > 0)) continue;
      const radius: number = Math.max(
        radii[points[0]],
        radii[points[1]],
        radii[points[2]],
      );
      const longest: number = Math.sqrt(Math.max(
        u[0] ** 2 + u[1] ** 2 + u[2] ** 2,
        v[0] ** 2 + v[1] ** 2 + v[2] ** 2,
        (u[0] - v[0]) ** 2 + (u[1] - v[1]) ** 2 + (u[2] - v[2]) ** 2,
      ));
      const apart: number = points.reduce(
        (least, point, corner) => Math.min(
          least,
          // What is known is told of the ball around the point.
          readRoom(room, slots[corner], links, solid, places, point, here) +
            declared!.balls[4 * (solids.length + point) + 3],
        ),
        Infinity,
      );
      if (apart >= radius + longest / Math.sqrt(3)) continue;
      if (
        !readSolidDistance("apart", { type: "convex", solid: TRIANGLE, corners: packTriangle(corners, 0), spread: 0 }, 7 * solids.length, shape, 7 * solid, poses, radius, work)
      )
        continue;
      const { near, normal, pointA, pointB } = work.trial;
      const { rigid } = solids[solid];
      const up: readonly number[] = [-normal.x, -normal.y, -normal.z];
      const at: readonly number[] = [pointB.x, pointB.y, pointB.z];
      const carried: readonly number[] = carryPlace(sweep, rigid, at);
      const depth: number = radius - near + up[0] * carried[0] + up[1] * carried[1] + up[2] * carried[2] -
        Math.max(0, ...slots.map((
        slot,
      ) => left.get(slot) ?? 0));
      if (!(depth > 0)) continue;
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
        points[weights.indexOf(Math.max(...weights))],
      );
      const { rule } = wall;
      const lever: ILooseLever = {
        points: [...points],
        shares: [...weights],
        rigid,
        arm: armOf(sweep, rigid, at),
        still: rule.still,
      };
      const push: number = pressDepth(
        rule,
        from.give,
        area,
        depth,
        depth,
        weighLever(sweep, lever, up),
        length,
      );
      pushLever(
        sweep,
        lever,
        up.map((value) => push * value),
      );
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
      const way: readonly number[] = [0, 1, 2].map(
        (axis) => [...points].reduce((sum, point, k) => sum + weights[k] * (places[3 * point + axis] - before[3 * point + axis]), 0) - at[axis] + stood[axis] - carryPlace(sweep, rigid, at)[axis],
      );
      const rise: number = way[0] * up[0] + way[1] * up[1] + way[2] * up[2];
      const { force: drag } = holdSlip(
        sweep,
        lever,
        way.map((value, axis) => value - rise * up[axis]),
        rule.friction * push,
      );
      gatherPush(touches, wall, {
        force: up.map((value, axis) => -push * value - drag[axis]),
        place: at,
        normal: up.map((value) => -value),
        approach: way.map((value) => value / length),
        depth: 0,
        strikes: false,
      });
    }
}
