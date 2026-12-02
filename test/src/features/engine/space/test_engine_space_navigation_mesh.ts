import {
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type {
  IAutoMovieFootprint,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Routes use a fixed conservative mesh, with separate walking and link costs.
 *
 * Scenarios:
 * 1. An overhead prism at exact headroom leaves a direct walk.
 * 2. A blocking prism gives the analytic shortest detour and nearest point.
 * 3. A directed link crosses a split mesh and its reverse fails.
 * 4. Mesh and route admission identify the failed input.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Separates direct, detour, discontinuous crossing and refusal behaviors on the admitted horizontal mesh.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the engine export and reads polygons, nearest points, walking clearance, route corners, lengths, links and refusals.
 * @evidence contracts/development/testing.md#independent-expectations A square of half-width 1 expands the obstacle to [3,7] x [2,8]. Each end leg of the shortest detour has offsets (1,3), and the horizontal leg is 4 m. The two end legs and link on the split route have lengths 1, 4 and 1 m.
 */
export function test_engine_space_navigation_mesh(): void {
  const area: IAutoMovieFootprint = {
    outer: AutoMovieEngineSpace.footprintRing(rectangle(0, 0, 10, 10)),
    holes: [],
  };
  const body: AutoMovieEngineNavigationMesh.IProps = {
    area,
    radius: 1,
    height: 2,
  };
  const from: IAutoMovieVector3 = point(2, 5);
  const to: IAutoMovieVector3 = point(8, 5);
  const footprint: readonly IAutoMovieVector3[] = rectangle(4, 3, 6, 7);
  const open = AutoMovieEngineNavigationMesh.prepare({
    ...body,
    ground: 3,
    obstacles: [{ footprint, bottom: 5 }],
  });
  if (!open.success) throw new Error(open.fix);
  const straight = open.value.route({ ...from, y: 3 }, { ...to, y: 3 });
  if (!straight.success) throw new Error(straight.fix);
  TestValidator.equals("one inset rectangle", open.value.polygons.length, 1);
  TestValidator.predicate("closed inset corner", () =>
    vclose(open.value.polygons[0]![0]!, { x: 1, y: 3, z: 1 }, 1e-12),
  );
  TestValidator.equals(
    "a straight walk has two points",
    straight.value.waypoints.length,
    2,
  );
  TestValidator.predicate("direct length", () =>
    nclose(straight.value.length, 6, 1e-12),
  );

  const blocked = AutoMovieEngineNavigationMesh.prepare({
    ...body,
    obstacles: [{ footprint }],
  });
  if (!blocked.success) throw new Error(blocked.fix);
  const walk = blocked.value.route(from, to);
  if (!walk.success) throw new Error(walk.fix);
  TestValidator.equals("two bends", walk.value.waypoints.length, 4);
  TestValidator.predicate(
    "equal detours pick the lower z bends",
    () =>
      vclose(walk.value.waypoints[1]!, point(3, 2), 1e-12) &&
      vclose(walk.value.waypoints[2]!, point(7, 2), 1e-12),
  );
  TestValidator.predicate("shortest detour length", () =>
    nclose(walk.value.length, 4 + 2 * Math.sqrt(10), 1e-12),
  );
  TestValidator.equals(
    "obstacle blocks the chord",
    blocked.value.clear(from, to),
    false,
  );
  TestValidator.equals(
    "clearance includes tangency",
    blocked.value.clear(point(3, 2), point(7, 2)),
    true,
  );
  const nearest: IAutoMovieVector3 | null = blocked.value.nearest(
    { x: 5, y: 1.5, z: 5 },
    2.5,
  );
  TestValidator.predicate(
    "leftmost nearest point at inclusive 3D distance",
    () => nearest !== null && vclose(nearest, point(3, 5), 1e-12),
  );
  TestValidator.equals(
    "distance bound",
    blocked.value.nearest({ x: 5, y: 1.5, z: 5 }, 2.49),
    null,
  );
  TestValidator.predicate("start off mesh", () => {
    const result = blocked.value.route(point(0, 5), to);
    return !result.success && result.type === "from";
  });
  TestValidator.predicate("end off mesh", () => {
    const result = blocked.value.route(from, { ...to, y: 1 });
    return !result.success && result.type === "to";
  });

  const barrier: readonly IAutoMovieVector3[] = rectangle(4, 0, 6, 10);
  const link: AutoMovieEngineNavigationMesh.ILink = {
    id: "crossing",
    from: point(3, 5),
    to: point(7, 5),
  };
  const linked = AutoMovieEngineNavigationMesh.prepare({
    ...body,
    obstacles: [{ footprint: barrier }],
    links: [link],
  });
  if (!linked.success) throw new Error(linked.fix);
  const crossed = linked.value.route(from, to);
  if (!crossed.success) throw new Error(crossed.fix);
  TestValidator.equals(
    "departure waypoint identifies the link",
    crossed.value.links,
    [{ waypoint: 1, link: link.id }],
  );
  TestValidator.predicate("length includes the crossing", () =>
    nclose(crossed.value.length, 6, 1e-12),
  );
  TestValidator.predicate("a one-way link cannot be reversed", () => {
    const result = linked.value.route(to, from);
    return !result.success && result.type === "unreachable";
  });
  const shortcuts = AutoMovieEngineNavigationMesh.prepare({
    ...body,
    links: [{ ...link, cost: 0, both: true }],
  });
  if (!shortcuts.success) throw new Error(shortcuts.fix);
  const shortcut = shortcuts.value.route(to, from);
  if (!shortcut.success) throw new Error(shortcut.fix);
  TestValidator.equals(
    "discounted link beats a clear chord in reverse",
    shortcut.value.links,
    [{ waypoint: 1, link: link.id }],
  );

  const holed = AutoMovieEngineNavigationMesh.prepare({
    ...body,
    area: { ...area, holes: [AutoMovieEngineSpace.footprintRing(footprint)] },
  });
  if (!holed.success) throw new Error(holed.fix);
  TestValidator.equals(
    "a hole also blocks the chord",
    holed.value.clear(from, to),
    false,
  );
  TestValidator.predicate("unsupported outer outline", () => {
    const result = AutoMovieEngineNavigationMesh.prepare({
      ...body,
      area: {
        ...area,
        outer: AutoMovieEngineSpace.footprintRing([
          point(0, 0),
          point(0, 10),
          point(10, 10),
        ]),
      },
    });
    return (
      !result.success && result.type === "area" && result.axis === "area.outer"
    );
  });
  TestValidator.predicate("zero radius", () => {
    const result = AutoMovieEngineNavigationMesh.prepare({
      ...body,
      radius: 0,
    });
    return (
      !result.success && result.type === "radius" && result.axis === "radius"
    );
  });
  TestValidator.predicate("no positive-area inset", () => {
    const result = AutoMovieEngineNavigationMesh.prepare({
      ...body,
      radius: 5,
    });
    return !result.success && result.type === "area";
  });
  TestValidator.predicate("off-mesh link", () => {
    const result = AutoMovieEngineNavigationMesh.prepare({
      ...body,
      links: [{ ...link, from: point(0, 5) }],
    });
    return (
      !result.success && result.type === "link" && result.axis === "links[0]"
    );
  });
}

function point(x: number, z: number): IAutoMovieVector3 {
  return { x, y: 0, z };
}

function rectangle(
  left: number,
  near: number,
  right: number,
  far: number,
): readonly IAutoMovieVector3[] {
  return [
    point(left, near),
    point(left, far),
    point(right, far),
    point(right, near),
  ];
}
