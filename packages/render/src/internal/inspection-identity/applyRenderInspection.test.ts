import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieInspectionLegendEntry, IAutoMovieInspectionRequest, IAutoMovieMark } from "@automovie/interface";
import * as THREE from "three";

import { isLineSegments2 } from "../three-kinds/isLineSegments2";
import { applyRenderInspection } from "./applyRenderInspection";
import { parseInspectionRequest } from "./parseInspectionRequest";

describe("applyRenderInspection", (): void => {
  /** Plane corners read from float32 vertex buffers, metres. */
  const TOLERANCE: number = 1e-6;

  /** The request read from named text values. */
  function read(values: readonly (readonly [string, string])[]): IAutoMovieInspectionRequest {
    const map: Map<string, string> = new Map(values);
    return parseInspectionRequest((key: string): string | undefined => map.get(key));
  }

  /** A stage holding one red two-metre floor square. */
  function stage(): THREE.Scene {
    const scene: THREE.Scene = new THREE.Scene();
    const floor: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide }),
    );
    floor.name = "floor";
    scene.add(floor);
    scene.updateMatrixWorld(true);
    return scene;
  }

  /** A blank texture of the given pixel size. */
  function image(width: number, height: number): THREE.Texture {
    return new THREE.DataTexture(new Uint8Array(width * height * 4), width, height);
  }

  /** The laid underlay plane. */
  function underlay(scene: THREE.Scene): THREE.Mesh {
    const plane: THREE.Object3D | undefined = scene.getObjectByName("underlay");
    assert.ok(plane instanceof THREE.Mesh, "an underlay plane is laid");
    plane.updateWorldMatrix(true, false);
    return plane;
  }

  /** The world point of the plane's vertex at texture coordinates (u, v). */
  function corner(plane: THREE.Mesh, u: number, v: number): number[] {
    const position = plane.geometry.getAttribute("position");
    const uv = plane.geometry.getAttribute("uv");
    for (let i: number = 0; i < position.count; ++i)
      if (uv.getX(i) === u && uv.getY(i) === v)
        return plane.localToWorld(new THREE.Vector3().fromBufferAttribute(position, i)).toArray();
    throw new Error(`No vertex at texture coordinates (${u}, ${v})`);
  }

  function close(actual: readonly number[], expected: readonly number[], name: string): void {
    assert.equal(actual.length, expected.length, name);
    for (const [index, value] of actual.entries())
      assert.ok(Math.abs(value - (expected[index] ?? NaN)) <= TOLERANCE, `${name}: ${actual.join(",")}`);
  }

  test("draws a floor grid's lines, axes and origin, one path per line named by its coordinate", (): void => {
    // From x -1 to 2 and z -2 to 1 at a 1 m step: four x lines and four z
    // lines, of which x0 and z0 are the axes, and the origin.
    const scene: THREE.Scene = stage();
    const grid = applyRenderInspection({
      scene,
      request: { ...read([]), marks: ["grid"], grid: read([["grid", "-1,-2,2,1"]]).grid },
    });
    assert.deepEqual(
      [...grid.legend].sort((a: IAutoMovieInspectionLegendEntry, b: IAutoMovieInspectionLegendEntry): number =>
        a.label < b.label ? -1 : 1,
      ),
      [
        { label: "floor grid axis", color: 0x00c853, count: 2 },
        { label: "floor grid line", color: 0x26c6da, count: 6 },
        { label: "floor grid origin", color: 0x000000, count: 1 },
      ],
    );
    assert.deepEqual(
      grid.selected.filter((path: string): boolean => path.startsWith("grid")),
      ["grid/x-1", "grid/x0", "grid/x1", "grid/x2", "grid/z-2", "grid/z-1", "grid/z0", "grid/z1", "grid/origin"],
    );
    grid.restore();
  });

  test("refuses the grid kinds without a grid", (): void => {
    assert.throws((): unknown => applyRenderInspection({ scene: stage(), request: { ...read([]), marks: ["grid"] } }));
  });

  test("lays a corner underlay's supplied texture and removes the plane without disposing it", (): void => {
    // Over x 0 to 8 and z 0 to 6: an 8 m by 6 m plane centred at (4, 0, 3),
    // the image's top-left corner at the smaller x and z.
    const scene: THREE.Scene = stage();
    const texture: THREE.Texture = image(800, 600);
    let disposed: boolean = false;
    texture.addEventListener("dispose", (): void => {
      disposed = true;
    });
    try {
      const laid = applyRenderInspection({
        scene,
        request: read([["underlay", "plan:0,0,8,6"]]),
        references: { plan: texture },
      });
      const plane: THREE.Mesh = underlay(scene);
      assert.ok(plane.material instanceof THREE.MeshBasicMaterial);
      assert.equal(plane.material.map, texture);
      close([...corner(plane, 0, 1), ...corner(plane, 1, 0)], [0, 0, 0, 8, 0, 6], "top-left then bottom-right");
      laid.restore();
      assert.deepEqual([scene.getObjectByName("underlay"), disposed], [undefined, false]);
    } finally {
      texture.dispose();
    }
  });

  test("refuses an underlay naming no supplied reference and leaves the scene as it was", (): void => {
    const scene: THREE.Scene = stage();
    const children: THREE.Object3D[] = [...scene.children];
    assert.throws((): unknown =>
      applyRenderInspection({ scene, request: read([["underlay", "plan:0,0,8,6"]]), references: {} }),
    );
    assert.deepEqual(scene.children, children);
  });

  test("lays a pinned image at its pinned scale and turn and reads the calibration into the legend", (): void => {
    // A 400 x 200 px image pinned (0, 0) to (0, 0) and (400, 0) to (8, 0) is
    // 0.02 m per pixel and unturned, 8 m by 4 m; pinned (400, 0) to (0, 8) it
    // turns a quarter, its top edge along +z and its far corner at (-4, 8).
    const scene: THREE.Scene = stage();
    const bar: THREE.Texture = image(400, 200);
    try {
      const lay = (text: string) =>
        applyRenderInspection({ scene, request: read([["underlay", text]]), references: { bar } });
      const straight = lay("bar@pin=0,0,0,0@pin=400,0,8,0");
      const unturned: THREE.Mesh = underlay(scene);
      close([...corner(unturned, 0, 1), ...corner(unturned, 1, 0)], [0, 0, 0, 8, 0, 4], "unturned");
      straight.restore();
      const turned = lay("bar@pin=0,0,0,0@pin=400,0,0,8");
      const quarter: THREE.Mesh = underlay(scene);
      close([...corner(quarter, 0, 1), ...corner(quarter, 1, 0)], [0, 0, 0, -4, 0, 8], "turned");
      assert.deepEqual(
        turned.legend.filter((entry: IAutoMovieInspectionLegendEntry): boolean => entry.label.startsWith("underlay")),
        [{ label: "underlay bar at 0.02 m per pixel, turned 90 degrees", color: 0xffffff, count: 1 }],
      );
      turned.restore();
    } finally {
      bar.dispose();
    }
  });

  test("refuses a corner rectangle that would stretch the image, naming both ratios and the pin form", (): void => {
    // The 400 x 200 image is 2 wide over high; an 8 m by 3 m rectangle is 2.667.
    const scene: THREE.Scene = stage();
    const bar: THREE.Texture = image(400, 200);
    try {
      assert.throws(
        (): unknown => applyRenderInspection({ scene, request: read([["underlay", "bar:0,0,8,3"]]), references: { bar } }),
        (error: unknown): boolean =>
          error instanceof Error &&
          error.message.includes("width over depth 2.667") &&
          error.message.includes("width over height 2;") &&
          error.message.includes("@pin="),
      );
      assert.equal(scene.getObjectByName("underlay"), undefined);
    } finally {
      bar.dispose();
    }
  });

  test("paints flags separately from their recoloured kind as a new mark set is applied", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const mark = (path: string, flagged: boolean): IAutoMovieMark => ({
      path,
      kind: "axis",
      label: "Axis",
      color: 0x00ff00,
      flagged,
      anchor: null,
      shape: { type: "segments", points: [0, 0, 0, 0, 1, 0] },
    });
    const handle = applyRenderInspection({
      scene,
      request: {
        ...read([]),
        marks: ["axis"],
        color: [{ pattern: "axis", color: 0x00ffff }],
      },
      marks: [mark("start", false), mark("middle", true), mark("end", false)],
    });
    function observedColors(): number[] {
      const colors: number[] = [];
      scene.traverse((object: THREE.Object3D): void => {
        if (!isLineSegments2(object)) return;
        const from = object.geometry.getAttribute("instanceColorStart");
        for (let i: number = 0; i < from.count; ++i)
          colors.push(new THREE.Color().setRGB(from.getX(i), from.getY(i), from.getZ(i)).getHex());
      });
      return colors;
    }
    try {
      assert.deepEqual(observedColors(), [0x00ffff, 0xff00ff, 0x00ffff]);
      assert.deepEqual(handle.legend, [
        { label: "Axis", color: 0x00ffff, count: 2 },
        { label: "Axis (flagged)", color: 0xff00ff, count: 1 },
      ]);
      handle.update([mark("end", true)]);
      assert.deepEqual(observedColors(), [0xff00ff]);
      assert.deepEqual(handle.legend, [{ label: "Axis (flagged)", color: 0xff00ff, count: 1 }]);
      handle.update([mark("end", false)]);
      assert.deepEqual(observedColors(), [0x00ffff]);
      assert.deepEqual(handle.legend, [{ label: "Axis", color: 0x00ffff, count: 1 }]);
    } finally {
      handle.restore();
    }
  });
});
