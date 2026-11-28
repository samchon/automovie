import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionRequest,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectionScene } from "../../internal/InspectionScene";

/**
 * An inspection lays a metre grid and a supplied reference image on the stage
 * floor, so blocking reads as metric numbers, and refuses what it cannot draw.
 *
 * Scenarios:
 *
 * 1. `grid` and `underlay` read their rectangle and defaults (1 m step, floor at
 *    0, half opacity) and their options, and each request formats back to an
 *    equal request.
 * 2. An inverted rectangle, a zero step, 2,000 steps, an unknown option, an
 *    opacity of 1.5 and an underlay without a name are refused.
 * 3. A grid from x -1 to 2 and z -2 to 1 draws six lines, two axes and the origin,
 *    one path per line named by its coordinate, and `marks=grid` is refused
 *    without `grid`.
 * 4. An underlay over x 0 to 8 and z 0 to 6 lays the supplied texture on a plane 8
 *    m by 6 m centred at (4, 0, 3) with the image's top-left corner at the
 *    smaller x and z; restore removes the plane without disposing the texture.
 * 5. An underlay naming no supplied reference throws and leaves the scene as it
 *    was.
 */
export function test_render_scene_inspection_grid(): void {
  function read(entries: [string, string][]): IAutoMovieInspectionRequest {
    const values: Map<string, string> = new Map<string, string>(entries);
    return AutoMovieRenderInspectionRequest.parseRequest(
      (key: string): string | undefined => values.get(key),
    );
  }
  function again(
    request: IAutoMovieInspectionRequest,
  ): IAutoMovieInspectionRequest {
    return read(AutoMovieRenderInspectionRequest.formatRequest(request));
  }

  // 1. Reading and writing.
  const plain: IAutoMovieInspectionRequest = read([
    ["grid", "-1,-2,2,1"],
    ["underlay", "plan:0,0,8,6"],
    ["pick", "0.5:0.5"],
  ]);
  TestValidator.equals(
    "defaults",
    [plain.grid, plain.underlay],
    [
      { min: { x: -1, z: -2 }, max: { x: 2, z: 1 }, y: 0, step: 1 },
      {
        name: "plan",
        min: { x: 0, z: 0 },
        max: { x: 8, z: 6 },
        y: 0,
        opacity: 0.5,
      },
    ],
  );
  const options: IAutoMovieInspectionRequest = read([
    ["grid", "0,0,3,3@step=0.5@y=0.1"],
    ["underlay", "plan:0,0,8,6@opacity=0.4@y=0.01"],
  ]);
  TestValidator.equals(
    "options",
    [options.grid?.step, options.grid?.y, options.underlay?.opacity],
    [0.5, 0.1, 0.4],
  );
  TestValidator.equals("round trip with defaults", again(plain), plain);
  TestValidator.equals("round trip with options", again(options), options);

  // 2. Refusals.
  for (const bad of [
    ["grid", "2,0,1,1"],
    ["grid", "0,0,1,1@step=0"],
    ["grid", "0,0,2000,1"],
    ["grid", "0,0,1,1@size=2"],
    ["underlay", "plan:0,0,1,1@opacity=1.5"],
    ["underlay", ":0,0,1,1"],
  ] satisfies [string, string][])
    TestValidator.error(JSON.stringify(bad), (): void => {
      read([bad]);
    });

  // 3. The grid's marks.
  const stage: THREE.Scene = InspectionScene.scene(
    InspectionScene.quad("floor"),
  );
  const grid: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({
        marks: ["grid"],
        grid: plain.grid,
      }),
    });
  TestValidator.equals(
    "each kind is counted",
    [...grid.legend].sort(
      (
        a: IAutoMovieInspectionLegendEntry,
        b: IAutoMovieInspectionLegendEntry,
      ): number => (a.label < b.label ? -1 : 1),
    ),
    [
      { label: "floor grid axis", color: 0x00c853, count: 2 },
      { label: "floor grid line", color: 0x26c6da, count: 6 },
      { label: "floor grid origin", color: 0x000000, count: 1 },
    ],
  );
  TestValidator.equals(
    "one path per line, named by its coordinate",
    grid.selected.filter((path: string): boolean => path.startsWith("grid")),
    [
      "grid/x-1",
      "grid/x0",
      "grid/x1",
      "grid/x2",
      "grid/z-2",
      "grid/z-1",
      "grid/z0",
      "grid/z1",
      "grid/origin",
    ],
  );
  grid.restore();
  TestValidator.error("grid kinds exist only with a grid", (): void => {
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ marks: ["grid"] }),
    });
  });

  // 4. The underlay.
  const texture: THREE.Texture = new THREE.Texture();
  let disposed: boolean = false;
  texture.addEventListener("dispose", (): void => {
    disposed = true;
  });
  const laid: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ underlay: plain.underlay }),
      references: { plan: texture },
    });
  const plane: THREE.Object3D | undefined = stage.getObjectByName("underlay");
  TestValidator.predicate(
    "the plane carries the supplied texture",
    plane instanceof THREE.Mesh &&
      (plane.material as THREE.MeshBasicMaterial).map === texture,
  );
  const mesh: THREE.Mesh = plane as THREE.Mesh;
  mesh.geometry.computeBoundingBox();
  const size: THREE.Vector3 = mesh.geometry.boundingBox!.getSize(
    new THREE.Vector3(),
  );
  InspectionScene.close(
    "8 m by 6 m at (4, 0, 3)",
    [size.x, size.y, size.z, ...mesh.position.toArray()],
    [8, 0, 6, 4, 0, 3],
  );
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("position");
  const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("uv");
  const corner: number = Array.from(
    { length: position.count },
    (_: unknown, i: number): number => i,
  ).find((i: number): boolean => position.getX(i) < 0 && position.getZ(i) < 0)!;
  InspectionScene.close(
    "the image's top-left corner lies at the smaller x and z",
    [uv.getX(corner), uv.getY(corner)],
    [0, 1],
  );
  laid.restore();
  TestValidator.equals(
    "restore removes the plane but keeps the texture",
    [stage.getObjectByName("underlay"), disposed],
    [undefined, false],
  );

  // 5. An unknown reference.
  const children: number = stage.children.length;
  TestValidator.error("an unknown reference is refused", (): void => {
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ underlay: plain.underlay }),
      references: {},
    });
  });
  TestValidator.equals(
    "the refused scene is unchanged",
    stage.children.length,
    children,
  );
  texture.dispose();
}
