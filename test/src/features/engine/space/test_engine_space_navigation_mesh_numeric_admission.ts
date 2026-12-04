import {
  AutoMovieEngineNavigationMesh,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Refuse mesh dimensions and input coordinates that cannot describe a route.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the preparation and query admission boundaries in a horizontal mesh.
 * @evidence contracts/development/testing.md#behavioral-verification Submits invalid body dimensions, a prism, a ring, a crossing, and query positions through the engine exports.
 * @evidence contracts/development/testing.md#independent-expectations Names each bad input in the refusal and uses the mesh's exact x = 1 inset boundary for the valid unbounded nearest query.
 */
export function test_engine_space_navigation_mesh_numeric_admission(): void {
  const corners: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 10 },
    { x: 10, y: 0, z: 10 },
    { x: 10, y: 0, z: 0 },
  ];
  const props: AutoMovieEngineNavigationMesh.IProps = {
    area: { outer: AutoMovieEngineSpace.footprintRing(corners), holes: [] },
    radius: 1,
    height: 2,
  };
  const start: IAutoMovieVector3 = { x: 2, y: 0, z: 5 };
  const end: IAutoMovieVector3 = { x: 8, y: 0, z: 5 };
  const bad: readonly [
    AutoMovieEngineNavigationMesh.RefusalKind,
    string,
    Partial<AutoMovieEngineNavigationMesh.IProps>,
  ][] = [
    ["radius", "radius", { radius: Infinity }],
    ["area", "height", { height: Infinity }],
    ["area", "ground", { ground: Infinity }],
    ["area", "step", { step: Infinity }],
    [
      "area",
      "area.outer",
      {
        area: {
          outer: AutoMovieEngineSpace.footprintRing(
            corners.map((corner) =>
              corner.x === 10 ? { ...corner, x: Infinity } : corner,
            ),
          ),
          holes: [],
        },
      },
    ],
    ["area", "obstacles[0]", { obstacles: [{ footprint: corners, top: NaN }] }],
    [
      "link",
      "links[0].cost",
      { links: [{ id: "crossing", from: start, to: end, cost: Infinity }] },
    ],
  ];
  for (const [kind, axis, input] of bad) {
    const result = AutoMovieEngineNavigationMesh.prepare({
      ...props,
      ...input,
    });
    if (result.success) throw new Error(`accepted invalid ${axis}`);
    TestValidator.equals(axis, [result.type, result.axis], [kind, axis]);
  }

  const prepared = AutoMovieEngineNavigationMesh.prepare(props);
  if (!prepared.success) throw new Error(prepared.fix);
  const mesh = prepared.value;
  const nonfinite: IAutoMovieVector3 = { ...start, x: Infinity };
  TestValidator.equals(
    "nonfinite nearest point",
    mesh.nearest(nonfinite, Infinity),
    null,
  );
  TestValidator.equals("nonfinite segment", mesh.clear(nonfinite, end), false);
  const route = mesh.route(nonfinite, end);
  if (route.success) throw new Error("accepted a nonfinite departure");
  TestValidator.equals("nonfinite departure", route.type, "from");
  TestValidator.equals(
    "unbounded distance to a finite point",
    mesh.nearest({ x: 0, y: 0, z: 5 }, Infinity),
    { x: 1, y: 0, z: 5 },
  );
}
