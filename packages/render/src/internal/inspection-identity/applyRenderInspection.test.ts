import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieGeometryConstruction } from "@automovie/geometry";
import type {
  IAutoMovieConstructionCurve,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
} from "@automovie/interface";
import * as THREE from "three";
import type { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";

import {
  AutoMovieRenderInspection,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderSectionRenderer,
} from "../../index";
import { listDrawFaults } from "../draw-faults/listDrawFaults";
import { InspectionScene } from "../test/render/InspectionScene";
import { compileMaterialShaderSource } from "../test/render/compileMaterialShaderSource";
import { readMarkPolyline } from "../test/render/readMarkPolyline";
import { singleMaterial } from "../test/render/singleMaterial";
import { isDrawn } from "../three-kinds/isDrawn";
import { isLineSegments2 } from "../three-kinds/isLineSegments2";
import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";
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
      assert.ok(Math.abs(value - expected[index]!) <= TOLERANCE, `${name}: ${actual.join(",")}`);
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

  test("draws a grid of a million lines as one plane and names a hundred a side and those spelled out", (): void => {
    const scene: THREE.Scene = stage();
    const request = {
      ...read([]),
      marks: ["grid"],
      grid: read([["grid", "0,0,10000,10000@step=0.01"]]).grid,
      label: ["grid/x37.25"],
    };
    const grid = applyRenderInspection({ scene, request });
    const names: string[] = grid.selected.filter((path: string): boolean => path.startsWith("grid"));
    assert.ok(names.length < 300);
    for (const name of ["grid/x0", "grid/x37.25", "grid/x100", "grid/z10000"]) assert.ok(names.includes(name), name);
    assert.equal(
      grid.legend.find(({ label }: IAutoMovieInspectionLegendEntry): boolean => label === "floor grid line")?.count,
      2_000_000,
    );
    const drawn: THREE.Object3D[] = [];
    scene.traverse((object: THREE.Object3D): void => {
      if (object.name === "grid") drawn.push(object);
    });
    assert.equal(drawn.length, 1);
    grid.restore();
    // One line alone is drawn as its own stroke, without the plane.
    const line = applyRenderInspection({ scene, request: { ...request, parts: ["grid/x37.25"] } });
    assert.deepEqual(line.selected, ["grid/x37.25"]);
    assert.equal(scene.getObjectByName("grid"), undefined);
    line.restore();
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

  test("draws without an underlay that names no supplied reference and tells it", (): void => {
    const scene: THREE.Scene = stage();
    const children: THREE.Object3D[] = [...scene.children];
    const drawn = applyRenderInspection({ scene, request: read([["underlay", "plan:0,0,8,6"]]), references: {} });
    assert.equal(scene.getObjectByName("underlay"), undefined);
    assert.ok(drawn.legend.some(({ label }): boolean => label.includes('"plan" is not laid')));
    drawn.restore();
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

  test("keeps the shape of an image in a corner rectangle that would stretch it, and tells it", (): void => {
    // The 400 x 200 image is 4 m deep at 8 m across, about the centre of the 3 m rectangle.
    const scene: THREE.Scene = stage();
    const bar: THREE.Texture = image(400, 200);
    try {
      const laid = applyRenderInspection({ scene, request: read([["underlay", "bar:0,0,8,3"]]), references: { bar } });
      const plane: THREE.Mesh = underlay(scene);
      close([...corner(plane, 0, 1), ...corner(plane, 1, 0)], [0, 0, -0.5, 8, 0, 3.5], "kept shape");
      assert.ok(laid.legend.some(({ label }): boolean => label.includes("4 m deep instead of 3 m")));
      laid.restore();
    } finally {
      bar.dispose();
    }
  });

  test("draws another pass as if it were applied anew, over the same marks", (): void => {
    const request: IAutoMovieInspectionRequest = InspectionScene.ask({
      parts: ["left", "joint"],
      marks: ["edge", "joint"],
      color: [{ pattern: "left", color: 0x336699 }],
      section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
      layers: ["left"],
    });
    const marks: IAutoMovieMark[] = [
      // In the colour the faces pass reserves for the front of a surface.
      InspectionScene.mark("joint", "joint", INSPECTION_PALETTE.front, { type: "segments", points: [0, 0, 0, 1, 0, 0] }),
    ];
    function build(shade: string): { scene: THREE.Scene; own: unknown[]; handle: IAutoMovieRenderInspectionHandle } {
      const scene: THREE.Scene = InspectionScene.scene(InspectionScene.quad("left"), InspectionScene.quad("right", 2));
      const own: unknown[] = scene.children.map((object): unknown => (object as THREE.Mesh).material);
      return { scene, own, handle: applyRenderInspection({ scene, request: { ...request, shade }, marks }) };
    }
    function look({ scene, handle }: ReturnType<typeof build>): unknown {
      const drawn: unknown[] = [];
      scene.traverse((object: THREE.Object3D): void => {
        if (!isDrawn(object)) return;
        const material: THREE.Material = singleMaterial(object.material);
        drawn.push([object.name, object.type, object.layers.mask, material.type, material.clippingPlanes?.length ?? 0]);
      });
      return { drawn, legend: handle.legend, selected: handle.selected, effects: handle.effects };
    }
    const kept: ReturnType<typeof build> = build("beauty");
    const strokes: readonly THREE.Object3D[] = InspectionScene.strokes(kept.scene);
    assert.ok(strokes.length !== 0);
    for (const shade of ["faces", "clay", "depth", "outline", "beauty"]) {
      const anew: ReturnType<typeof build> = build(shade);
      kept.handle.shade(shade);
      assert.deepEqual(look(kept), look(anew), shade);
      const now: ReadonlySet<THREE.Object3D> = new Set(InspectionScene.strokes(kept.scene));
      assert.ok(strokes.every((line): boolean => now.has(line)), `${shade} built its marks again`);
      assert.throws((): void => kept.handle.shade("no such pass"));
      assert.deepEqual(look(kept), look(anew), `${shade} after a refused pass`);
      anew.handle.restore();
    }
    kept.handle.restore();
    assert.deepEqual(kept.scene.children.map((object): unknown => (object as THREE.Mesh).material), kept.own);
    assert.equal(kept.handle.effects, 0);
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
      handle.update([]);
      assert.deepEqual(scene.children, []);
      assert.deepEqual(handle.legend, []);
      handle.update([mark("end", false)]);
      assert.equal(scene.children.length, 1);
      assert.deepEqual(observedColors(), [0x00ffff]);
      assert.deepEqual(handle.legend, [{ label: "Axis", color: 0x00ffff, count: 1 }]);
    } finally {
      handle.restore();
    }
  });
});

describe("selection", (): void => {
  /**
   * One path grammar selects objects and marks alike, because a mark's path
   * extends the path of the object it belongs to.
   *
   * Scenarios:
   *
   * 1. `parts` naming one section curve of a form, `hero/torso/section/1`, draws
   *    that curve alone, takes the form's surface off its layers, and records
   *    only that path.
   * 2. `parts` naming the form's object, `hero`, selects the object and every curve
   *    under its path, and records them all.
   * 3. A `parts`, `hide`, `label` or `color` pattern that matches no object, mark or
   *    kind is refused, leaving the scene as it was.
   *
   */
  test("selects objects and marks by one path grammar", (): void => {
    const hero: THREE.Mesh = InspectionScene.quad("hero");
    const stage: THREE.Scene = InspectionScene.scene(hero);
    function ring(n: number, z: number) {
      return {
        id: `torso/section/${n}`,
        kind: "section" as const,
        part: "torso",
        closed: true,
        points: [0, 0, z, 1, 0, z, 0, 1, z],
        flagged: false,
      };
    }
    const marks: IAutoMovieMark[] =
      AutoMovieGeometryConstruction.markConstructionCurves(
        [ring(0, 0), ring(1, 1), ring(2, 2)],
        "hero",
      );

    // 1. One curve.
    const one: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply(
      {
        scene: stage,
        request: InspectionScene.ask({
          parts: ["hero/torso/section/1"],
          marks: ["curve"],
        }),
        marks,
      },
    );
    assert.deepEqual([
        InspectionScene.segments(InspectionScene.strokes(stage)[0]!).map(
          (s: number[]): number => s[2]!,
        ),
        hero.layers.mask,
        one.selected,
      ],
      [[1, 1, 1], 0, ["hero/torso/section/1"]],
    );
    one.restore();

    // 2. The object and its marks.
    const whole: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ parts: ["hero"], marks: ["curve"] }),
        marks,
      });
    assert.deepEqual([
        InspectionScene.segments(InspectionScene.strokes(stage)[0]!).length,
        hero.layers.mask,
        whole.selected,
      ],
      [
        9,
        1,
        [
          "hero",
          "hero/torso/section/0",
          "hero/torso/section/1",
          "hero/torso/section/2",
        ],
      ],
    );
    whole.restore();

    // 3. Patterns matching nothing.
    for (const changes of [
      { parts: ["hero/torso/section/9"] },
      { hide: ["villain"] },
      { label: ["villain"] },
      { color: [{ pattern: "villain", color: 0x123456 }] },
    ])
      assert.throws((): void => {
        AutoMovieRenderInspection.apply({
          scene: stage,
          request: InspectionScene.ask({ marks: ["curve"], ...changes }),
          marks,
        });
      });
    assert.deepEqual([stage.children.length, hero.layers.mask],
      [1, 1],
    );
  });
});

describe("colour", (): void => {
  /**
   * `color` recolours the objects and mark kinds its patterns match for one
   * picture, under the colour law.
   *
   * Scenarios:
   *
   * 1. Under the beauty shade, `color` naming a quad and a mark kind gives the quad
   *    an unlit material of that colour and draws the kind's marks in its colour,
   *    listed under that colour in the legend; the other quad keeps its own
   *    material.
   * 2. Under the clay shade the coloured quad is lit in its colour.
   * 3. A later entry wins over an earlier one for the same quad.
   * 4. A colour that makes one kind share another kind's colour is refused naming
   *    both, and a colour on an object under a guide pass is refused.
   * 5. `restore` gives the quad its own material back.
   *
   */
  test("recolours matched objects and mark kinds for one picture under the colour law", (): void => {
    const left: THREE.Mesh = InspectionScene.quad("left", -2, 1);
    const right: THREE.Mesh = InspectionScene.quad("right", 2, 1);
    const own: THREE.Material | THREE.Material[] = left.material;
    const stage: THREE.Scene = InspectionScene.scene(left, right);
    const marks = [
      InspectionScene.mark("left/knee", "joint", 0x111111, {
        type: "segments",
        points: [0, 0, 0, 1, 0, 0],
      }),
      InspectionScene.mark("left/push", "contact", 0x222222, {
        type: "segments",
        points: [0, 1, 0, 1, 1, 0],
      }),
    ];
    function hex(mesh: THREE.Mesh): number {
      const material: THREE.Material = singleMaterial(mesh.material);
      if (
        !AutoMovieRenderThreeKind.isMeshBasicMaterial(material) &&
        !AutoMovieRenderThreeKind.isMeshLambertMaterial(material) &&
        !AutoMovieRenderThreeKind.isMeshStandardMaterial(material)
      )
        throw new Error("Expected a coloured material");
      return material.color.getHex();
    }

    // 1. Beauty.
    const beauty: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          marks: ["joint", "contact"],
          color: [
            { pattern: "left", color: 0x336699 },
            { pattern: "joint", color: 0xaa5500 },
          ],
        }),
        marks,
      });
    assert.deepEqual([
        singleMaterial(left.material).type,
        hex(left),
        right.material !== own && singleMaterial(right.material).type,
        InspectionScene.colors(InspectionScene.strokes(stage)[0]!),
        beauty.legend,
      ],
      [
        "MeshBasicMaterial",
        0x336699,
        "MeshBasicMaterial",
        [0xaa5500, 0x222222],
        [
          { label: "joint", color: 0xaa5500, count: 1 },
          { label: "contact", color: 0x222222, count: 1 },
        ],
      ],
    );
    assert.ok(hex(right) === 0xff0000,
    );
    beauty.restore();

    // 2. Clay.
    const clay: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          shade: "clay",
          color: [{ pattern: "left", color: 0x336699 }],
        }),
      });
    assert.deepEqual([singleMaterial(left.material).type, hex(left)],
      ["MeshLambertMaterial", 0x336699],
    );
    clay.restore();

    // 3. A later entry wins.
    const later: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          color: [
            { pattern: "left", color: 0x336699 },
            { pattern: "*", color: 0x996633 },
          ],
        }),
      });
    assert.deepEqual(hex(left), 0x996633);
    later.restore();

    // 4. What cannot be told apart or coloured is named.
    const shared: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({
        marks: ["joint", "contact"],
        color: [{ pattern: "joint", color: 0x222222 }],
      }),
      marks,
    });
    assert.deepEqual(shared.legend, [
      { label: "joint", color: 0x222222, count: 1 },
      { label: 'contact (same colour as "joint")', color: 0x222222, count: 1 },
    ]);
    shared.restore();
    const depth: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({
        shade: "depth",
        color: [{ pattern: "left", color: 0x336699 }],
      }),
    });
    assert.ok(depth.legend.some(({ label, count }) => label === "surfaces that keep the depth shade" && count === 1));
    depth.restore();

    // 5. Restored.
    assert.ok(left.material === own && stage.children.length === 2,
    );
  });
});

describe("mark colour law", (): void => {
  /**
   * Where two kinds in one picture share a colour, or a kind takes a colour the
   * picture reserves, the legend names whose colour it is, and a clash between
   * kinds that are not drawn together is no clash.
   *
   * Scenarios:
   *
   * 1. Of the kinds `joint` and `contact` in one colour the legend's second names
   *    the first.
   * 2. The same two kinds with only `joint` asked have a plain legend, because only
   *    one is drawn.
   * 3. A kind in the flag colour names the flag; a kind in the clay grey names the
   *    clay under the clay shade and nothing under the beauty shade; a kind in the
   *    faces shade's back colour names the back under that shade.
   * 4. Two marks of one kind that disagree on colour or label keep the first, and
   *    the legend lists what the other asks for.
   * 5. A measured kind, the open edge, names the supplied kind that took its red.
   * 6. Restoring leaves the scene's children and the quad's material as they were.
   *
   */
  test("names whose colour a drawn kind shares, of another kind or a reserved one", (): void => {
    const panel: THREE.Mesh = InspectionScene.quad("panel");
    const material: THREE.Material | THREE.Material[] = panel.material;
    const stage: THREE.Scene = InspectionScene.scene(panel);
    function dot(
      path: string,
      kind: string,
      color: number,
      label: string = kind,
    ): IAutoMovieMark {
      return InspectionScene.mark(
        path,
        kind,
        color,
        { type: "points", points: [0, 0, 0] },
        { label },
      );
    }
    /** The legend has exactly one entry that says whose colour is shared, or none. */
    function names(
      title: string,
      marks: IAutoMovieMark[],
      changes: Parameters<typeof InspectionScene.ask>[0],
      wanted: RegExp | null,
    ): void {
      const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask(changes),
        marks,
      });
      const labels: string[] = handle.legend.map(({ label }): string => label);
      handle.restore();
      const told: string[] = labels.filter((label: string): boolean => /same colour as|also asked as/u.test(label));
      assert.equal(told.length, wanted === null ? 0 : 1, `${title}: ${labels.join("; ")}`);
      if (wanted !== null) assert.match(told[0]!, wanted, title);
      assert.ok(stage.children.length === 1 && panel.material === material);
    }

    // 1. Two kinds, one colour.
    const pair: IAutoMovieMark[] = [
      dot("panel/knee", "joint", 0x123456),
      dot("panel/push", "contact", 0x123456),
    ];
    names("two kinds in one colour", pair, { marks: ["joint", "contact"] }, /^contact \(same colour as "joint"\)$/u);

    // 2. Only one of them drawn.
    names("one of them drawn", pair, { marks: ["joint"] }, null);

    // 3. Reserved colours.
    names(
      "the flag colour",
      [dot("panel/knee", "joint", 0xff00ff)],
      { marks: ["joint"] },
      /^joint \(same colour as the flag\)$/u,
    );
    names(
      "the clay grey under clay",
      [dot("panel/knee", "joint", 0xbdbdbd)],
      { marks: ["joint"], shade: "clay" },
      /^joint \(same colour as .*clay.*\)$/u,
    );
    names("the clay grey under beauty", [dot("panel/knee", "joint", 0xbdbdbd)], { marks: ["joint"] }, null);
    names(
      "the back colour under faces",
      [dot("panel/knee", "joint", 0x8b1a1a)],
      { marks: ["joint"], shade: "faces" },
      /^joint \(same colour as .*back.*\)$/u,
    );

    // 4. One kind, two entries.
    names(
      "one kind in two colours",
      [dot("panel/a", "joint", 0x111111), dot("panel/b", "joint", 0x222222)],
      { marks: ["joint"] },
      /^joint \(also asked as "joint" #222222\)$/u,
    );
    names(
      "one kind under two labels",
      [
        dot("panel/a", "joint", 0x111111, "knee"),
        dot("panel/b", "joint", 0x111111, "elbow"),
      ],
      { marks: ["joint"] },
      /^knee \(also asked as "elbow" #111111\)$/u,
    );

    // 5. A supplied kind against a measured one.
    names(
      "a supplied kind in the open edge red",
      [dot("panel/knee", "joint", 0xff3b30)],
      { marks: ["joint", "defect/open"] },
      /\(same colour as "joint"\)$/u,
    );
  });
});

describe("unknown mark kind", (): void => {
  /**
   * A `marks` pattern is matched against the kinds that exist, those of the
   * supplied marks and those the inspection measures, and one that matches none
   * is refused with the kinds listed, before the scene changes.
   *
   * Scenarios:
   *
   * 1. With supplied kinds `curve/section` and `joint`, the pattern `curve/spline`
   *    is refused, and the message names the pattern and lists `curve/section`,
   *    `joint`, `defect/open`, `defect/non-manifold`, `defect/inconsistent` and
   *    `defect/degenerate`, and not `defect/sliver` while no sliver limit is set;
   *    the scene keeps its children and layer masks.
   * 2. `defect/sliver` is refused without a sliver limit and accepted with one.
   * 3. A bare `curve` selects every curve kind and a bare `section` the section
   *    kind, under the path grammar.
   * 4. With no `marks` pattern nothing supplied is drawn, and no kind is checked.
   *
   */
  test("refuses a marks pattern matching no supplied or measured kind, listing the kinds", (): void => {
    const stage: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("panel"),
    );
    const marks = [
      InspectionScene.mark("panel/ring", "curve/section", 0x59a0f4, {
        type: "polyline",
        points: [0, 0, 0, 1, 0, 0],
        closed: false,
      }),
      InspectionScene.mark("panel/knee", "joint", 0xff7eb6, {
        type: "points",
        points: [0, 0, 0],
      }),
    ];

    // 1. An unknown pattern.
    const children: number = stage.children.length;
    try {
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["curve/spline"] }),
        marks,
      });
      assert.ok(false);
    } catch (error) {
      const message: string = error instanceof Error ? error.message : "";
      assert.ok(message.includes("curve/spline") &&
          [
            "curve/section",
            "joint",
            "defect/open",
            "defect/non-manifold",
            "defect/inconsistent",
            "defect/degenerate",
          ].every((kind: string): boolean => message.includes(kind)) &&
          !message.includes("defect/sliver"),
      );
    }
    assert.deepEqual([stage.children.length, stage.children[0]!.layers.mask],
      [children, 1],
    );

    // 2. The sliver kind exists only with its limit.
    assert.throws((): void => {
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["defect/sliver"] }),
      });
    });
    AutoMovieRenderInspection.apply({
      scene: stage,
      request: InspectionScene.ask({ marks: ["defect/sliver"], sliver: 30 }),
    }).restore();

    // 3. Bare names under the path grammar.
    function drawnBy(pattern: string): number {
      const handle: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene: stage,
          request: InspectionScene.ask({ marks: [pattern] }),
          marks,
        });
      const count: number =
        InspectionScene.strokes(stage).length +
        InspectionScene.dots(stage).length;
      handle.restore();
      return count;
    }
    assert.deepEqual([drawnBy("curve"), drawnBy("section"), drawnBy("joint")],
      [1, 1, 1],
    );

    // 4. No pattern.
    const none: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({}),
        marks,
      });
    assert.deepEqual([
        InspectionScene.strokes(stage).length,
        InspectionScene.dots(stage).length,
        none.legend,
      ],
      [0, 0, []],
    );
    none.restore();
  });
});

describe("mark shapes", (): void => {
  /**
   * Each of the four mark shapes is built into screen-space line and point
   * objects at the given positions, in its kind's colour, at the requested width,
   * and a malformed mark is reported without drawing it.
   *
   * Scenarios:
   *
   * 1. An open and a closed polyline, two segments and one arrow in world space give
   *    one line object of two, three, two and five segments at the authored ends,
   *    the arrow's head four lines from its tip back a quarter of its length and
   *    out an eighth on two perpendicular axes, every segment in its kind's
   *    colour, a line material four pixels wide whose resolution is the size
   *    `resize` was given; two points give one points object at the authored
   *    places, twelve pixels across and not attenuated.
   * 2. A polyline of one place, segments of an odd count of ends, arrows with more
   *    origins than vectors, coordinates that are not triples and a points mark
   *    without a point each have a fault naming the mark's path. Restoring
   *    leaves the scene's children as they were.
   * 3. Without x-ray the line shader is patched to lead both ends toward the eye
   *    after they reach view space, and the points shader after its projection;
   *    with x-ray neither is patched.
   *
   */
  test("builds each mark shape into screen-space lines and points and reports a malformed mark", (): void => {
    // 1. Every shape.
    const marks: IAutoMovieMark[] = [
      InspectionScene.mark("wire/trace", "trace", 0x112233, {
        type: "polyline",
        points: [0, 0, 0, 1, 0, 0, 1, 1, 0],
        closed: false,
      }),
      InspectionScene.mark("wire/ring", "ring", 0x445566, {
        type: "polyline",
        points: [0, 0, 1, 1, 0, 1, 0, 1, 1],
        closed: true,
      }),
      InspectionScene.mark("wire/pieces", "pieces", 0x778899, {
        type: "segments",
        points: [0, 0, 2, 0, 1, 2, 5, 5, 5, 6, 5, 5],
      }),
      InspectionScene.mark("wire/push", "push", 0xaabbcc, {
        type: "arrows",
        origins: [0, 0, 0],
        vectors: [2, 0, 0],
      }),
      InspectionScene.mark("wire/places", "places", 0x13579b, {
        type: "points",
        points: [1, 2, 3, -1, -2, -3],
      }),
    ];
    const stage: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("panel"),
    );
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          marks: ["trace", "ring", "pieces", "push", "places"],
          stroke: 4,
        }),
        marks,
      });
    const lines: LineSegments2[] = InspectionScene.strokes(stage);
    assert.deepEqual(lines.length, 1);
    const ends: number[] = InspectionScene.segments(lines[0]!).flat();
    InspectionScene.close(
      "every segment end",
      ends,
      [
        // open polyline
        0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0,
        // closed polyline
        0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 0, 1,
        // segments
        0, 0, 2, 0, 1, 2, 5, 5, 5, 6, 5, 5,
        // arrow: shaft, then the head
        0, 0, 0, 2, 0, 0, 2, 0, 0, 1.5, 0, 0.25, 2, 0, 0, 1.5, 0, -0.25, 2, 0, 0,
        1.5, -0.25, 0, 2, 0, 0, 1.5, 0.25, 0,
      ],
    );
    assert.deepEqual(InspectionScene.colors(lines[0]!),
      [
        ...new Array<number>(2).fill(0x112233),
        ...new Array<number>(3).fill(0x445566),
        ...new Array<number>(2).fill(0x778899),
        ...new Array<number>(5).fill(0xaabbcc),
      ],
    );
    handle.resize(640, 360);
    assert.deepEqual([
        InspectionScene.material(lines[0]!).linewidth,
        InspectionScene.material(lines[0]!).worldUnits,
        InspectionScene.material(lines[0]!).resolution.toArray(),
      ],
      [4, false, [640, 360]],
    );
    const places: THREE.Points[] = InspectionScene.dots(stage);
    assert.deepEqual(InspectionScene.points(places[0]!),
      [
        { at: [1, 2, 3], color: 0x13579b },
        { at: [-1, -2, -3], color: 0x13579b },
      ],
    );
    const dot: THREE.Material = singleMaterial(places[0]!.material);
    if (!AutoMovieRenderThreeKind.isPointsMaterial(dot))
      throw new Error("Expected a points material");
    assert.deepEqual([places.length, dot.size, dot.sizeAttenuation],
      [1, 12, false],
    );
    handle.restore();

    // 2. Malformed marks.
    const malformed: [string, IAutoMovieMark.IShape][] = [
      ["one place", { type: "polyline", points: [0, 0, 0], closed: false }],
      ["odd ends", { type: "segments", points: [0, 0, 0, 1, 0, 0, 2, 0, 0] }],
      [
        "more origins",
        { type: "arrows", origins: [0, 0, 0, 1, 1, 1], vectors: [1, 0, 0] },
      ],
      ["not triples", { type: "points", points: [0, 0] }],
      ["no point", { type: "points", points: [] }],
    ];
    for (const [title, shape] of malformed) {
      const before: number = stage.children.length;
      const inspection: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene: stage,
          request: InspectionScene.ask({ marks: ["bad"] }),
          marks: [InspectionScene.mark(`odd/${title}`, "bad", 0x123456, shape)],
        });
      try {
        const { findings } = listDrawFaults(stage);
        assert.deepEqual(findings.map(({ code }) => code), ["mark-malformed"]);
        assert.ok(findings[0]!.message.includes(`odd/${title}`));
        assert.equal(InspectionScene.strokes(stage).length, 0);
        assert.equal(InspectionScene.dots(stage).length, 0);
      } finally {
        inspection.restore();
      }
      assert.deepEqual(stage.children.length,
        before,
      );
    }

    // 3. Depth lead.
    function compiled(xray: boolean): string[] {
      const scene: THREE.Scene = InspectionScene.scene();
      const applied: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene,
          request: InspectionScene.ask({ marks: ["**"], xray }),
          marks: [marks[0]!, marks[4]!],
        });
      const line: LineMaterial = InspectionScene.strokes(scene)[0]!.material;
      const out: string[] = [
        compileMaterialShaderSource(line, line).vertexShader,
        compileMaterialShaderSource(
          InspectionScene.dots(scene)[0]!.material,
          THREE.ShaderLib.points,
        ).vertexShader,
      ];
      applied.restore();
      return out;
    }
    const [line, points]: string[] = compiled(false);
    assert.ok(line!.includes("start.xyz -= ( isOrthographic") &&
        line!.includes("end.xyz -= ( isOrthographic") &&
        line!.indexOf("start.xyz -=") >
          line!.indexOf("vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );"),
    );
    assert.ok(points!.includes("mvPosition.xyz -= ( isOrthographic"),
    );
    assert.ok(compiled(true).every(
        (text: string): boolean => !text.includes("isOrthographic ?"),
      ),
    );
  });
});

describe("flagged marks", (): void => {
  /**
   * A flagged mark is drawn in the flag colour and counted under a flag entry of
   * the legend that names its kind, while its kind's unflagged marks keep the
   * kind's colour and entry.
   *
   * Scenarios:
   *
   * 1. Two unflagged and one flagged `curve/axis` marks draw their segments in cyan,
   *    cyan and magenta, and the legend lists `axis curve` in cyan counting two,
   *    then `axis curve (flagged)` in magenta counting one.
   * 2. A kind whose only mark is flagged has only its flag entry, because its own
   *    colour is not in the picture.
   * 3. Without any flagged mark the legend has no flag entry.
   *
   */
  test("draws a flagged mark in the flag colour under its own legend entry", (): void => {
    const stage: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("panel"),
    );
    function axis(path: string, flagged: boolean) {
      return InspectionScene.mark(
        path,
        "curve/axis",
        0x00e5ff,
        { type: "segments", points: [0, 0, 0, 0, 1, 0] },
        { label: "axis curve", flagged },
      );
    }

    // 1. Mixed.
    const mixed: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["curve"] }),
        marks: [
          axis("panel/a", false),
          axis("panel/b", true),
          axis("panel/c", false),
        ],
      });
    assert.deepEqual(InspectionScene.colors(InspectionScene.strokes(stage)[0]!),
      [0x00e5ff, 0xff00ff, 0x00e5ff],
    );
    assert.deepEqual(mixed.legend, [
      { label: "axis curve", color: 0x00e5ff, count: 2 },
      { label: "axis curve (flagged)", color: 0xff00ff, count: 1 },
    ]);
    mixed.restore();

    // 2. Only flagged.
    const only: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["curve"] }),
        marks: [axis("panel/b", true)],
      });
    assert.deepEqual(only.legend,
      [{ label: "axis curve (flagged)", color: 0xff00ff, count: 1 }],
    );
    only.restore();

    // 3. None flagged.
    const plain: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({ marks: ["curve"] }),
        marks: [axis("panel/a", false)],
      });
    assert.deepEqual(plain.legend, [
      { label: "axis curve", color: 0x00e5ff, count: 1 },
    ]);
    plain.restore();
  });
});

describe("anchored marks", (): void => {
  /**
   * A mark with an anchor is drawn in its anchor's local frame and follows the
   * anchor when it moves, and marks handed to `update` replace the supplied
   * ones.
   *
   * Scenarios:
   *
   * 1. A segment authored from the origin to one metre up, anchored to a quad three
   *    metres along X, is drawn from (3, 0, 0) to (3, 1, 0).
   * 2. After the quad moves two metres up and turns a quarter about Z, the drawn
   *    segment stays where it was until `update` runs, then starts at (3, 2, 0)
   *    and runs one metre along -X.
   * 3. An unanchored mark stays in world space although the inspection's group sits
   *    under a moved scene root.
   * 4. Marks handed to `update` replace the drawn ones and rewrite `selected` and
   *    `legend` in place, and an anchor no scene object has is reported naming the
   *    mark and the anchor.
   *
   */
  test("draws an anchored mark in its anchor's frame, following the anchor and replaced on update", (): void => {
    // 1. Drawn in the anchor's frame.
    const panel: THREE.Mesh = InspectionScene.quad("panel", 3);
    const stage: THREE.Scene = InspectionScene.scene(panel);
    const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply(
      {
        scene: stage,
        request: InspectionScene.ask({ marks: ["probe"] }),
        marks: [
          InspectionScene.mark(
            "panel/probe",
            "probe",
            0x00aa00,
            { type: "segments", points: [0, 0, 0, 0, 1, 0] },
            { anchor: "panel" },
          ),
        ],
      },
    );
    InspectionScene.close(
      "the segment is in the anchor's frame",
      InspectionScene.segments(InspectionScene.strokes(stage)[0]!)[0]!,
      [3, 0, 0, 3, 1, 0],
    );

    // 2. Follows after an update.
    panel.position.set(3, 2, 0);
    panel.rotation.z = Math.PI / 2;
    stage.updateMatrixWorld(true);
    InspectionScene.close(
      "before an update the segment stays",
      InspectionScene.segments(InspectionScene.strokes(stage)[0]!)[0]!,
      [3, 0, 0, 3, 1, 0],
    );
    handle.update();
    InspectionScene.close(
      "after an update it follows the moved anchor",
      InspectionScene.segments(InspectionScene.strokes(stage)[0]!)[0]!,
      [3, 2, 0, 2, 2, 0],
    );
    handle.restore();

    // 3. World space under a moved root.
    const root: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("panel"),
    );
    root.position.set(0, 5, 0);
    root.updateMatrixWorld(true);
    const world: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply(
      {
        scene: root,
        request: InspectionScene.ask({ marks: ["probe"] }),
        marks: [
          InspectionScene.mark("probe", "probe", 0x00aa00, {
            type: "segments",
            points: [1, 0, 0, 1, 1, 0],
          }),
        ],
      },
    );
    InspectionScene.close(
      "an unanchored mark stays in world space",
      InspectionScene.segments(InspectionScene.strokes(root)[0]!)[0]!,
      [1, 0, 0, 1, 1, 0],
    );
    world.restore();

    // 4. Replacing marks.
    const swap: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("panel"),
    );
    const replaced: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply(
      {
        scene: swap,
        request: InspectionScene.ask({ marks: ["probe"] }),
        marks: [
          InspectionScene.mark("panel/first", "probe", 0x00aa00, {
            type: "points",
            points: [0, 0, 0],
          }),
        ],
      },
    );
    const selected: string[] = replaced.selected;
    const legend: typeof replaced.legend = replaced.legend;
    replaced.update([
      InspectionScene.mark("panel/second", "probe", 0x00aa00, {
        type: "segments",
        points: [0, 0, 0, 2, 0, 0],
      }),
    ]);
    assert.deepEqual([
        InspectionScene.dots(swap).length,
        InspectionScene.strokes(swap).length,
        InspectionScene.segments(InspectionScene.strokes(swap)[0]!),
      ],
      [0, 1, [[0, 0, 0, 2, 0, 0]]],
    );
    assert.deepEqual([
        selected === replaced.selected,
        selected,
        legend === replaced.legend,
        legend,
      ],
      [
        true,
        ["panel", "panel/second"],
        true,
        [{ label: "probe", color: 0x00aa00, count: 1 }],
      ],
    );
    replaced.restore();
    const unplaced: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: swap,
        request: InspectionScene.ask({ marks: ["probe"] }),
        marks: [
          InspectionScene.mark(
            "ghost/probe",
            "probe",
            0x00aa00,
            { type: "points", points: [0, 0, 0] },
            { anchor: "ghost" },
          ),
        ],
      });
    try {
      const { findings } = listDrawFaults(swap);
      assert.deepEqual(findings.map(({ code }) => code), ["mark-unplaced"]);
      assert.ok(findings[0]!.message.includes("ghost/probe"));
      assert.ok(findings[0]!.message.includes('"ghost"'));
      assert.equal(InspectionScene.dots(swap).length, 0);
      assert.ok(!unplaced.selected.includes("ghost/probe"));
    } finally {
      unplaced.restore();
    }
  });
});

describe("hidden anchors", (): void => {
  /**
   * A mark whose anchor object the request hides, or whose anchor is invisible,
   * is not drawn, while a mark whose own path is selected keeps its anchor's
   * visibility out of `parts`.
   *
   * Scenarios:
   *
   * 1. A contact mark at `probe/contact` anchored to `hero` is drawn and selected
   *    when nothing is hidden.
   * 2. With `hide` naming `hero`, the mark is neither drawn nor selected, although
   *    its own path is not under `hero`.
   * 3. With `hide` naming a sibling quad instead, the mark is drawn again.
   * 4. With `hero` made invisible, the mark is not drawn.
   * 5. With `parts` naming only the mark's path, the mark is drawn although its
   *    anchor is not selected and is taken off every layer.
   *
   */
  test("skips a mark whose anchor is hidden or invisible unless its own path is selected", (): void => {
    const hero: THREE.Mesh = InspectionScene.quad("hero");
    const stage: THREE.Scene = InspectionScene.scene(
      hero,
      InspectionScene.quad("prop", 4),
    );
    const marks = [
      InspectionScene.mark(
        "probe/contact",
        "contact",
        0x00c2a8,
        { type: "points", points: [0, 0, 0] },
        { anchor: "hero" },
      ),
    ];
    function drawn(changes: Parameters<typeof InspectionScene.ask>[0]): {
      drawn: number;
      selected: string[];
      heroMask: number;
    } {
      const handle: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene: stage,
          request: InspectionScene.ask({ marks: ["contact"], ...changes }),
          marks,
        });
      const out: { drawn: number; selected: string[]; heroMask: number } = {
        drawn: InspectionScene.dots(stage).length,
        selected: [...handle.selected],
        heroMask: hero.layers.mask,
      };
      handle.restore();
      return out;
    }

    // 1. Nothing hidden.
    assert.deepEqual(drawn({}), {
      drawn: 1,
      selected: ["hero", "prop", "probe/contact"],
      heroMask: 1,
    });

    // 2. The anchor hidden.
    assert.deepEqual(drawn({ hide: ["hero"] }),
      {
        drawn: 0,
        selected: ["prop"],
        heroMask: 0,
      },
    );

    // 3. A sibling hidden.
    assert.deepEqual(drawn({ hide: ["prop"] }),
      {
        drawn: 1,
        selected: ["hero", "probe/contact"],
        heroMask: 1,
      },
    );

    // 4. An invisible anchor.
    hero.visible = false;
    assert.deepEqual(drawn({}).drawn,
      0,
    );
    hero.visible = true;

    // 5. Parts naming the mark alone.
    assert.deepEqual(drawn({ parts: ["probe/contact"] }),
      { drawn: 1, selected: ["probe/contact"], heroMask: 0 },
    );
  });
});

describe("xray", (): void => {
  /**
   * With `xray` on, marks are drawn without the depth test and after everything
   * else; with it off they are depth-tested in the ordinary order.
   *
   * Scenarios:
   *
   * 1. With `xray` a line mark's material and a point mark's material neither test
   *    nor write depth, are drawn in the transparent pass, and their objects have
   *    the largest render order.
   * 2. Without `xray` both materials test and write depth, are opaque, and their
   *    objects keep render order zero.
   *
   */
  test("draws marks after everything without depth test only under xray", (): void => {
    function read(xray: boolean): (boolean | number)[][] {
      const stage: THREE.Scene = InspectionScene.scene(
        InspectionScene.quad("panel"),
      );
      const handle: IAutoMovieRenderInspectionHandle =
        AutoMovieRenderInspection.apply({
          scene: stage,
          request: InspectionScene.ask({ marks: ["probe"], xray }),
          marks: [
            InspectionScene.mark("panel/line", "probe", 0x00aa00, {
              type: "segments",
              points: [0, 0, 0, 1, 0, 0],
            }),
            InspectionScene.mark("panel/dot", "probe", 0x00aa00, {
              type: "points",
              points: [0, 0, 0],
            }),
          ],
        });
      const objects: THREE.Object3D[] = [
        InspectionScene.strokes(stage)[0]!,
        InspectionScene.dots(stage)[0]!,
      ];
      const out: (boolean | number)[][] = objects.map(
        (object: THREE.Object3D): (boolean | number)[] => {
          if (
            !AutoMovieRenderThreeKind.isMesh(object) &&
            !AutoMovieRenderThreeKind.isPoints(object)
          )
            throw new Error("Expected a drawn mark");
          const material: THREE.Material = singleMaterial(object.material);
          return [
            material.depthTest,
            material.depthWrite,
            material.transparent,
            object.renderOrder,
          ];
        },
      );
      handle.restore();
      return out;
    }

    // 1. X-ray.
    assert.deepEqual(read(true), [
      [false, false, true, Number.MAX_SAFE_INTEGER],
      [false, false, true, Number.MAX_SAFE_INTEGER],
    ]);

    // 2. Depth-tested.
    assert.deepEqual(read(false), [
      [true, true, false, 0],
      [true, true, false, 0],
    ]);
  });
});

describe("curves and defects", (): void => {
  /**
   * Construction curves handed over as marks, and mesh defects the inspection
   * measures itself, are drawn at the positions and in the colours the instrument
   * drew them in before marks were one type.
   *
   * Scenarios:
   *
   * 1. `markConstructionCurves` turns a closed section ring, an open guide and a
   *    flagged axis of a form built into `panel` into marks of kinds
   *    `curve/section`, `curve/guide` and `curve/axis` at paths `panel/<id>`,
   *    anchored to `panel`, sharing the curves' points, flagged where the curve
   *    was.
   * 2. Drawn under `marks=curve`, the ring's four sides, the guide's one segment and
   *    the axis's one segment lie at the authored points carried by `panel`'s
   *    placement, in blue `59a0f4`, green `59cb89` and the flag magenta, and the
   *    legend counts one section curve, one guide curve and one flagged axis
   *    curve.
   * 3. A two-metre quad under `marks=defect/open` has four open edges, drawn as four
   *    segments on its boundary in red `ff3b30`, at paths `open/defect/open/0` to
   *    `3`, counted as four `open edge`.
   * 4. After the quad's first vertex moves and `update` runs, the edge marks at that
   *    vertex follow it.
   * 5. Only the asked kinds are measured: `defect/degenerate` on the same quad draws
   *    nothing and adds no legend entry.
   *
   */
  test("draws construction curves and measured mesh defects at their positions and colours", (): void => {
    // 1. The producer.
    function curve(
      id: string,
      kind: IAutoMovieConstructionCurve.Kind,
      closed: boolean,
      points: number[],
      flagged: boolean = false,
    ): IAutoMovieConstructionCurve {
      return {
        id,
        kind,
        part: "torso",
        closed,
        points,
        flagged,
      };
    }
    const ring: IAutoMovieConstructionCurve = curve(
      "torso/section/0",
      "section",
      true,
      [-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0],
    );
    const guide: IAutoMovieConstructionCurve = curve(
      "torso/guide/0",
      "guide",
      false,
      [0, 0, 0, 0, 1, 0],
    );
    const axis: IAutoMovieConstructionCurve = curve(
      "torso/axis",
      "axis",
      false,
      [0, 0, -1, 0, 0, 1],
      true,
    );
    const marks: IAutoMovieMark[] =
      AutoMovieGeometryConstruction.markConstructionCurves(
        [ring, guide, axis],
        "panel",
      );
    assert.deepEqual(marks.map((mark: IAutoMovieMark) => [
        mark.path,
        mark.kind,
        mark.label,
        mark.color,
        mark.flagged,
        mark.anchor,
        mark.shape.type,
      ]),
      [
        [
          "panel/torso/section/0",
          "curve/section",
          "section curve",
          0x59a0f4,
          false,
          "panel",
          "polyline",
        ],
        [
          "panel/torso/guide/0",
          "curve/guide",
          "guide curve",
          0x59cb89,
          false,
          "panel",
          "polyline",
        ],
        [
          "panel/torso/axis",
          "curve/axis",
          "axis curve",
          0x00e5ff,
          true,
          "panel",
          "polyline",
        ],
      ],
    );
    assert.ok(readMarkPolyline(marks[0]).points === ring.points &&
        readMarkPolyline(marks[0]).closed &&
        !readMarkPolyline(marks[1]).closed,
    );
    assert.deepEqual(AutoMovieGeometryConstruction.markConstructionCurves([guide], "").map(
        (mark: IAutoMovieMark) => [mark.path, mark.anchor],
      ),
      [["torso/guide/0", ""]],
    );

    // 2. Drawn curves.
    const panel: THREE.Mesh = InspectionScene.quad("panel", 3);
    const form: THREE.Scene = InspectionScene.scene(panel);
    const curves: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: form,
        request: InspectionScene.ask({ marks: ["curve"] }),
        marks,
      });
    const lines = InspectionScene.strokes(form);
    assert.deepEqual(lines.length, 1);
    InspectionScene.close(
      "the curves lie at their points under panel's placement",
      InspectionScene.segments(lines[0]!).flat(),
      [
        2.5, -0.5, 0, 3.5, -0.5, 0, 3.5, -0.5, 0, 3.5, 0.5, 0, 3.5, 0.5, 0, 2.5,
        0.5, 0, 2.5, 0.5, 0, 2.5, -0.5, 0, 3, 0, 0, 3, 1, 0, 3, 0, -1, 3, 0, 1,
      ],
    );
    assert.deepEqual(InspectionScene.colors(lines[0]!),
      [0x59a0f4, 0x59a0f4, 0x59a0f4, 0x59a0f4, 0x59cb89, 0xff00ff],
    );
    assert.deepEqual(curves.legend, [
      { label: "section curve", color: 0x59a0f4, count: 1 },
      { label: "guide curve", color: 0x59cb89, count: 1 },
      { label: "axis curve (flagged)", color: 0xff00ff, count: 1 },
    ]);
    curves.restore();

    // 3. Measured open edges.
    const open: THREE.Mesh = InspectionScene.quad("open");
    const torn: THREE.Scene = InspectionScene.scene(open);
    const edges: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: torn,
        request: InspectionScene.ask({ marks: ["defect/open"] }),
      });
    const boundary = InspectionScene.strokes(torn);
    function sorted(segments: number[][]): string[] {
      return segments
        .map((s: number[]): string => {
          const ends: string[] = [s.slice(0, 3), s.slice(3)].map((p: number[]) =>
            p.map((v: number) => v.toFixed(6)).join(","),
          );
          return ends
            .sort((a: string, b: string): number => a.localeCompare(b))
            .join("|");
        })
        .sort((a: string, b: string): number => a.localeCompare(b));
    }
    assert.deepEqual(sorted(InspectionScene.segments(boundary[0]!)),
      sorted([
        [-1, 1, 0, 1, 1, 0],
        [1, 1, 0, 1, -1, 0],
        [1, -1, 0, -1, -1, 0],
        [-1, -1, 0, -1, 1, 0],
      ]),
    );
    assert.deepEqual([InspectionScene.colors(boundary[0]!), edges.selected, edges.legend],
      [
        [0xff3b30, 0xff3b30, 0xff3b30, 0xff3b30],
        [
          "open",
          "open/defect/open/0",
          "open/defect/open/1",
          "open/defect/open/2",
          "open/defect/open/3",
        ],
        [{ label: "open edge", color: 0xff3b30, count: 4 }],
      ],
    );

    // 4. The marks follow a moved vertex.
    const position: THREE.BufferAttribute = open.geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute;
    const corner: number[] = [
      position.getX(0),
      position.getY(0),
      position.getZ(0),
    ];
    position.setY(0, 3);
    edges.update();
    assert.ok(InspectionScene.segments(boundary[0]!).some(
        (s: number[]): boolean =>
          (s[0] === corner[0] && s[1] === 3) ||
          (s[3] === corner[0] && s[4] === 3),
      ),
    );
    edges.restore();

    // 5. Only asked kinds.
    const absent: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: torn,
        request: InspectionScene.ask({ marks: ["defect/degenerate"] }),
      });
    assert.deepEqual([InspectionScene.strokes(torn).length, absent.legend],
      [0, []],
    );
    absent.restore();
  });
});

describe("edges", (): void => {
  /**
   * Mesh edges are a measured mark kind, `edge`, drawn over any shade or alone,
   * on the selected meshes only, once per triangle side, and an inspection that
   * draws them changes no material flag.
   *
   * Scenarios:
   *
   * 1. `marks=edge` on a cube under the clay shade keeps the clay faces on their
   *    layer and draws the cube's 18 distinct triangle sides, its 12 edges and 6
   *    face diagonals, in the edge colour, counted as one `mesh edge` mark.
   * 2. With `surface` off the cube's faces are taken off every layer and the same 18
   *    sides are drawn alone.
   * 3. With two cubes and `parts` naming one, only that cube's sides are drawn.
   * 4. `edge` together with `defect/open` on a quad draws its 5 sides in the edge
   *    colour and its 4 boundary edges in the open edge red, both listed in the
   *    legend.
   * 5. An indexed cube and the same cube made non-indexed give the same set of
   *    sides.
   * 6. While and after edges are drawn, no material's `wireframe` flag changes, and
   *    `restore` leaves the scene with its own children.
   *
   */
  test("draws each selected mesh's triangle sides once as edge marks without changing material flags", (): void => {
    const EDGE: number = 0x2b3a67;
    function cube(
      name: string,
      x: number = 0,
      indexed: boolean = true,
    ): THREE.Mesh {
      const geometry: THREE.BufferGeometry = new THREE.BoxGeometry(1, 1, 1);
      const mesh: THREE.Mesh = new THREE.Mesh(
        indexed ? geometry : geometry.toNonIndexed(),
        new THREE.MeshBasicMaterial({ color: 0xff0000 }),
      );
      mesh.name = name;
      mesh.position.x = x;
      return mesh;
    }
    function sides(stage: THREE.Scene): string[] {
      return InspectionScene.strokes(stage)
        .flatMap((line) => InspectionScene.segments(line))
        .map((s: number[]): string =>
          [s.slice(0, 3), s.slice(3)]
            .map((p: number[]): string =>
              p.map((v: number): string => v.toFixed(4)).join(","),
            )
            .sort((a: string, b: string): number => a.localeCompare(b))
            .join("|"),
        )
        .sort((a: string, b: string): number => a.localeCompare(b));
    }
    function apply(
      stage: THREE.Scene,
      changes: Partial<IAutoMovieInspectionRequest>,
    ): IAutoMovieRenderInspectionHandle {
      return AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask(changes),
      });
    }

    // 1. Over the clay shade.
    const box: THREE.Mesh = cube("box");
    const stage: THREE.Scene = InspectionScene.scene(box);
    const over: IAutoMovieRenderInspectionHandle = apply(stage, {
      marks: ["edge"],
      shade: "clay",
    });
    assert.deepEqual([
        box.layers.mask,
        singleMaterial(box.material).type,
        sides(stage).length,
        [...new Set(InspectionScene.colors(InspectionScene.strokes(stage)[0]!))],
        over.legend,
        over.selected,
      ],
      [
        1,
        "MeshLambertMaterial",
        18,
        [EDGE],
        [{ label: "mesh edge", color: EDGE, count: 1 }],
        ["box", "box/edge"],
      ],
    );
    const drawnSides: string[] = sides(stage);
    over.restore();

    // 2. Alone.
    const alone: IAutoMovieRenderInspectionHandle = apply(stage, {
      marks: ["edge"],
      surface: false,
    });
    assert.deepEqual([box.layers.mask, sides(stage)],
      [0, drawnSides],
    );
    alone.restore();

    // 3. A part selection.
    const pair: THREE.Scene = InspectionScene.scene(cube("near"), cube("far", 5));
    const near: IAutoMovieRenderInspectionHandle = apply(pair, {
      marks: ["edge"],
      parts: ["near"],
    });
    assert.ok(sides(pair).length === 18 &&
        InspectionScene.strokes(pair).every((line) =>
          InspectionScene.segments(line).every(
            (s: number[]): boolean => s[0]! < 1 && s[3]! < 1,
          ),
        ),
    );
    near.restore();

    // 4. Edges and open edges.
    const sheet: THREE.Scene = InspectionScene.scene(
      InspectionScene.quad("sheet"),
    );
    const both: IAutoMovieRenderInspectionHandle = apply(sheet, {
      marks: ["edge", "defect/open"],
    });
    const colours: number[] = InspectionScene.strokes(sheet).flatMap((line) =>
      InspectionScene.colors(line),
    );
    assert.deepEqual([
        colours.filter((c: number): boolean => c === EDGE).length,
        colours.filter((c: number): boolean => c === 0xff3b30).length,
        both.legend,
      ],
      [
        5,
        4,
        [
          { label: "mesh edge", color: EDGE, count: 1 },
          { label: "open edge", color: 0xff3b30, count: 4 },
        ],
      ],
    );
    both.restore();

    // 5. Indexed and non-indexed.
    const loose: THREE.Scene = InspectionScene.scene(cube("box", 0, false));
    const unindexed: IAutoMovieRenderInspectionHandle = apply(loose, {
      marks: ["edge"],
    });
    assert.deepEqual(sides(loose),
      drawnSides,
    );
    unindexed.restore();

    // 6. No flag changes.
    function flags(): boolean[] {
      return [stage, loose].flatMap((scene: THREE.Scene): boolean[] => {
        const out: boolean[] = [];
        scene.traverse((object: THREE.Object3D): void => {
          if (!AutoMovieRenderThreeKind.isMesh(object)) return;
          for (const material of [object.material].flat())
            if (
              AutoMovieRenderThreeKind.isMeshBasicMaterial(material) ||
              AutoMovieRenderThreeKind.isMeshLambertMaterial(material)
            )
              out.push(material.wireframe);
        });
        return out;
      });
    }
    const during: IAutoMovieRenderInspectionHandle = apply(stage, {
      marks: ["edge"],
    });
    assert.deepEqual(flags().includes(true),
      false,
    );
    during.restore();
    assert.deepEqual([flags().includes(true), stage.children.length],
      [false, 1],
    );
  });
});

describe("refusals", (): void => {
  /**
   * A request the inspection cannot apply is refused without leaving a change
   * behind, and a cut sets and puts back the clipping state it borrows.
   *
   * Scenarios:
   *
   * 1. `parts` matching nothing, one unmatched pattern among matched ones, `hide`
   *    matching nothing and a zero stroke are each refused, leaving both quads'
   *    layers and materials and the scene's children as they were.
   * 2. A renderer that fails after isolation and the clay shade began undoes both.
   *    A mark that cannot be drawn is counted in the legend instead.
   * 3. A `+x` cut gives a quad's material one plane facing -X through the origin,
   *    clips by union and switches the renderer's local clipping on; `restore`
   *    puts back the same plane list, its intersection flag and the renderer's
   *    switch.
   *
   */
  test("refuses an inapplicable request without residue and returns borrowed clipping state", (): void => {
    // 1. Refused requests.
    const left: THREE.Mesh = InspectionScene.quad("left", -2, 1);
    const right: THREE.Mesh = InspectionScene.quad("right", 2, 1);
    const kept: THREE.Scene = InspectionScene.scene(left, right);
    const materials: (THREE.Material | THREE.Material[])[] = [
      left.material,
      right.material,
    ];
    function untouched(): boolean {
      return (
        left.layers.mask === 1 &&
        right.layers.mask === 1 &&
        left.material === materials[0] &&
        right.material === materials[1] &&
        kept.children.length === 2
      );
    }
    const refusals: [title: string, request: IAutoMovieInspectionRequest][] = [
      ["parts that match nothing", InspectionScene.ask({ parts: ["nobody"] })],
      [
        "one unmatched pattern among matched ones",
        InspectionScene.ask({ parts: ["left", "nobody"] }),
      ],
      [
        "hide that matches nothing",
        InspectionScene.ask({ hide: ["nobody"], shade: "clay" }),
      ],
      ["a zero stroke", InspectionScene.ask({ stroke: 0 })],
    ];
    for (const [title, request] of refusals) {
      assert.throws((): void => {
        AutoMovieRenderInspection.apply({ scene: kept, request });
      }, Error, title);
      assert.ok(untouched(), title);
    }

    // 2. A failure after changes began, and a mark without a shape.
    assert.throws((): void => {
      AutoMovieRenderInspection.apply({
        scene: kept,
        request: InspectionScene.ask({
          parts: ["left"],
          shade: "clay",
          section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
        }),
        renderer: {
          get localClippingEnabled(): boolean {
            throw new Error("lost");
          },
          set localClippingEnabled(_: boolean) {
            throw new Error("lost");
          },
        },
      });
    });
    assert.ok(untouched(),
    );
    const partly: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene: kept,
      request: InspectionScene.ask({ marks: ["probe"] }),
      marks: [
        InspectionScene.mark("left/rail", "probe", 0x00aa00, { type: "polyline", points: [0, 0, 0, 1, 0], closed: false }),
        { ...InspectionScene.mark("left/lost", "probe", 0x00aa00, { type: "points", points: [0, 0, 0] }), anchor: "nobody" },
      ],
    });
    assert.deepEqual(partly.legend.at(-1), { label: "marks not drawn", color: 0xff00ff, count: 2 });
    partly.restore();
    assert.ok(untouched());

    // 3. A cut.
    const slab: THREE.Mesh = InspectionScene.quad("slab");
    const clipped: THREE.Material = singleMaterial(slab.material);
    const prior: THREE.Plane[] = [
      new THREE.Plane(new THREE.Vector3(0, 1, 0), 100),
    ];
    clipped.clippingPlanes = prior;
    clipped.clipIntersection = true;
    const solid: THREE.Scene = InspectionScene.scene(slab);
    const renderer: IAutoMovieRenderSectionRenderer = {
      localClippingEnabled: false,
    };
    const cut: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply(
      {
        scene: solid,
        request: InspectionScene.ask({
          section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
        }),
        renderer,
      },
    );
    const plane: THREE.Plane | undefined = clipped.clippingPlanes?.[0];
    assert.ok(clipped.clippingPlanes !== prior &&
        clipped.clippingPlanes?.length === 1 &&
        plane !== undefined &&
        plane.normal.x === -1 &&
        Math.abs(plane.normal.y) === 0 &&
        Math.abs(plane.normal.z) === 0 &&
        Math.abs(plane.constant) === 0,
    );
    assert.deepEqual([clipped.clipIntersection, renderer.localClippingEnabled],
      [false, true],
    );
    cut.restore();
    assert.deepEqual([
        clipped.clippingPlanes === prior,
        clipped.clipIntersection,
        renderer.localClippingEnabled,
      ],
      [true, true, false],
    );
  });
});

describe("restore", (): void => {
  /**
   * `restore` puts back everything an inspection changed and releases everything
   * it made, and a second call changes nothing.
   *
   * Scenarios:
   *
   * 1. An inspection that isolates one of two quads, shades them clay, draws
   *    supplied line and point marks and measured open edges, and cuts the scene,
   *    while applied replaces the materials, takes the other quad off its layers,
   *    adds one child to the scene, sets the cut on the quads' materials and
   *    switches the renderer's clipping on.
   * 2. After `restore` the scene has its own children only, each quad its own
   *    material and layer mask, each material its prior clipping planes and
   *    intersection flag, the renderer its prior clipping switch, and every
   *    geometry and material the inspection made has been disposed.
   * 3. Marks replaced by `update` are disposed when replaced, and those that
   *    replaced them on `restore`.
   * 4. A second `restore` changes nothing and disposes nothing again.
   *
   */
  test("restores every change and releases everything made, once", (): void => {
    const left: THREE.Mesh = InspectionScene.quad("left", -2, 1);
    const right: THREE.Mesh = InspectionScene.quad("right", 2, 1);
    const stage: THREE.Scene = InspectionScene.scene(left, right);
    const own: (THREE.Material | THREE.Material[])[] = [
      left.material,
      right.material,
    ];
    const planes: THREE.Plane[] = [
      new THREE.Plane(new THREE.Vector3(1, 0, 0), 5),
    ];
    singleMaterial(left.material).clippingPlanes = planes;
    const renderer: IAutoMovieRenderSectionRenderer = {
      localClippingEnabled: false,
    };

    // Every geometry and material the inspection adds is watched for its dispose.
    const disposed: Set<object> = new Set<object>();
    const watched: Set<object> = new Set<object>();
    function watch(): void {
      return stage.traverse((object: THREE.Object3D): void => {
        if (
          !AutoMovieRenderThreeKind.isMesh(object) &&
          !AutoMovieRenderThreeKind.isPoints(object) &&
          !AutoMovieRenderThreeKind.isLine(object)
        )
          return;
        const resources: THREE.EventDispatcher<{ dispose: {} }>[] = [
          object.geometry,
          ...[object.material].flat(),
        ];
        for (const resource of resources)
          if (
            !watched.has(resource) &&
            !own
              .flat()
              .some(
                (material: THREE.Material | THREE.Material[]): boolean =>
                  material === resource,
              )
          ) {
            if (resource === left.geometry || resource === right.geometry)
              continue;
            watched.add(resource);
            resource.addEventListener("dispose", (): void => {
              if (disposed.has(resource)) disposed.add({});
              disposed.add(resource);
            });
          }
      });
    }

    // 1. Applied.
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene: stage,
        request: InspectionScene.ask({
          parts: ["left"],
          shade: "clay",
          marks: ["probe", "defect/open"],
          section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
        }),
        marks: [
          InspectionScene.mark("left/line", "probe", 0x00aa00, {
            type: "segments",
            points: [0, 0, 0, 1, 0, 0],
          }),
          InspectionScene.mark("left/dot", "probe", 0x00aa00, {
            type: "points",
            points: [0, 0, 0],
          }),
        ],
        renderer,
      });
    watch();
    assert.ok(stage.children.length === 3 &&
        left.material !== own[0] &&
        right.layers.mask === 0 &&
        renderer.localClippingEnabled &&
        singleMaterial(left.material).clippingPlanes?.length === 1,
    );
    assert.deepEqual([InspectionScene.strokes(stage).length, InspectionScene.dots(stage).length],
      [2, 1],
    );

    // 3. Replaced marks are released on replacement.
    const before: number = watched.size;
    handle.update([
      InspectionScene.mark("left/line", "probe", 0x00aa00, {
        type: "segments",
        points: [0, 0, 0, 2, 0, 0],
      }),
    ]);
    assert.ok(disposed.size >= 4 && disposed.size < before,
    );
    watch();

    // 2. Restored.
    handle.restore();
    assert.deepEqual([
        stage.children.length,
        left.material === own[0],
        right.material === own[1],
        left.layers.mask,
        right.layers.mask,
        singleMaterial(left.material).clippingPlanes === planes,
        singleMaterial(right.material).clippingPlanes,
        renderer.localClippingEnabled,
      ],
      [2, true, true, 1, 1, true, null, false],
    );
    // The shade's materials wait for its next picture, and go with the scene's own.
    for (const material of own.flat()) material.dispose();
    assert.deepEqual(disposed.size,
      watched.size,
    );

    // 4. A second restore.
    handle.restore();
    assert.deepEqual(disposed.size,
      watched.size,
    );
  });
});
