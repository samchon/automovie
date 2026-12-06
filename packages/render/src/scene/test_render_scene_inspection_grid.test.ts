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

import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";

/**
 * An inspection lays a metre grid and a supplied reference image on the stage
 * floor, so blocking reads as metric numbers, and refuses what it cannot draw.
 *
 * Scenarios:
 *
 * 1. `grid` and `underlay` read their rectangle and defaults (1 m step, floor at
 *    0, half opacity) and their options, the underlay's pin form reads its two
 *    pins and is written back as pins, and each request formats back to an
 *    equal request.
 * 2. An inverted rectangle, a zero step, 2,000 steps, an unknown option, an
 *    opacity of 1.5, an underlay without a name, pins coincident in the image
 *    or on the floor, one pin, three pins and a pin of three numbers are
 *    refused.
 * 3. A grid from x -1 to 2 and z -2 to 1 draws six lines, two axes and the origin,
 *    one path per line named by its coordinate, and `marks=grid` is refused
 *    without `grid`.
 * 4. An underlay over x 0 to 8 and z 0 to 6 lays the supplied texture on a plane 8
 *    m by 6 m centred at (4, 0, 3) with the image's top-left corner at the
 *    smaller x and z; restore removes the plane without disposing the texture.
 * 5. An underlay naming no supplied reference throws and leaves the scene as it
 *    was.
 * 6. A 400 x 200 px image pinned (0, 0) to (0, 0) and (400, 0) to (8, 0) lies
 *    unturned as an 8 m by 4 m plane; pinned (400, 0) to (0, 8) it is turned a
 *    quarter with its far corner at (-4, 8), and the legend reads 0.02 m per
 *    pixel and 90 degrees.
 * 7. The same image over an 8 m by 3 m rectangle is refused, naming the ratios
 *    2.667 and 2 and the pin form, before any plane is laid.
 *
 * Guards: a plane sized to the rectangle whatever the image's ratio passes
 * scenario 7 silently; a turn of the wrong sign lands the far corner at (4,
 * 8).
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
        kind: "corners",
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
  const pinned: IAutoMovieInspectionRequest = read([
    ["underlay", "bar@pin=0,0,0,0@pin=400,0,0,8@opacity=0.3"],
  ]);
  TestValidator.equals("the pin form", pinned.underlay, {
    kind: "pins",
    name: "bar",
    pins: [
      { pixel: { u: 0, v: 0 }, floor: { x: 0, z: 0 } },
      { pixel: { u: 400, v: 0 }, floor: { x: 0, z: 8 } },
    ],
    y: 0,
    opacity: 0.3,
  });
  TestValidator.equals(
    "the pin form is written back as pins",
    AutoMovieRenderInspectionRequest.formatRequest(pinned),
    [["underlay", "bar@pin=0,0,0,0@pin=400,0,0,8@y=0@opacity=0.3"]],
  );
  TestValidator.equals("round trip with pins", again(pinned), pinned);

  // 2. Refusals.
  for (const bad of [
    ["grid", "2,0,1,1"],
    ["grid", "0,0,1,1@step=0"],
    ["grid", "0,0,2000,1"],
    ["grid", "0,0,1,1@size=2"],
    ["underlay", "plan:0,0,1,1@opacity=1.5"],
    ["underlay", ":0,0,1,1"],
    ["underlay", "bar@pin=10,20,0,0@pin=10,20,5,0"],
    ["underlay", "bar@pin=0,0,3,4@pin=100,0,3,4"],
    ["underlay", "bar@pin=0,0,0,0"],
    ["underlay", "bar@pin=0,0,0,0@pin=1,0,1,0@pin=2,0,2,0"],
    ["underlay", "bar@pin=0,0,0@pin=1,0,1,0"],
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
  const texture: THREE.Texture = image(800, 600);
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

  // 6. Two pins over a 400 x 200 px image.
  const bar: THREE.Texture = image(400, 200);
  function lay(text: string): {
    handle: IAutoMovieRenderInspectionHandle;
    corner: (u: number, v: number) => number[];
  } {
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          underlay: read([["underlay", text]]).underlay,
        }),
        references: { bar },
      });
    const plane: THREE.Mesh = stage.getObjectByName("underlay") as THREE.Mesh;
    plane.updateWorldMatrix(true, false);
    const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      plane.geometry.getAttribute("position");
    const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
      plane.geometry.getAttribute("uv");
    return {
      handle,
      // The world point of the image corner at texture coordinates (u, v).
      corner: (u: number, v: number): number[] => {
        const index: number = Array.from(
          { length: position.count },
          (_: unknown, i: number): number => i,
        ).find((i: number): boolean => uv.getX(i) === u && uv.getY(i) === v)!;
        return plane
          .localToWorld(
            new THREE.Vector3().fromBufferAttribute(position, index),
          )
          .toArray();
      },
    };
  }
  const straight: ReturnType<typeof lay> = lay("bar@pin=0,0,0,0@pin=400,0,8,0");
  InspectionScene.close(
    "unturned, 8 m by 4 m from the origin",
    [...straight.corner(0, 1), ...straight.corner(1, 0)],
    [0, 0, 0, 8, 0, 4],
  );
  straight.handle.restore();
  const turned: ReturnType<typeof lay> = lay("bar@pin=0,0,0,0@pin=400,0,0,8");
  InspectionScene.close(
    "turned a quarter, its far corner at (-4, 8)",
    [...turned.corner(0, 1), ...turned.corner(1, 0)],
    [0, 0, 0, -4, 0, 8],
  );
  TestValidator.equals(
    "the legend reads the calibration back",
    turned.handle.legend.filter(
      (entry: IAutoMovieInspectionLegendEntry): boolean =>
        entry.label.startsWith("underlay"),
    ),
    [
      {
        label: "underlay bar at 0.02 m per pixel, turned 90 degrees",
        color: 0xffffff,
        count: 1,
      },
    ],
  );
  turned.handle.restore();

  // 7. A corner rectangle that would stretch the image.
  let refusal: string = "";
  try {
    lay("bar:0,0,8,3");
  } catch (error) {
    refusal = (error as Error).message;
  }
  TestValidator.predicate(
    "a stretching rectangle is refused, naming both ratios and the pin form",
    refusal.includes("width over depth 2.667") &&
      refusal.includes("width over height 2;") &&
      refusal.includes("@pin=") &&
      stage.getObjectByName("underlay") === undefined,
  );
  bar.dispose();

  /*
   * A texture of the given pixel size.
   */
  function image(width: number, height: number): THREE.Texture {
    return new THREE.DataTexture(
      new Uint8Array(width * height * 4),
      width,
      height,
    );
  }
}
