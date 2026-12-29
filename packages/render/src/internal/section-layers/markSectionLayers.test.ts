import { AutoMovieGeometryMath } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type { IAutoMovieMark, IAutoMovieSectionPlane } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test, vi } from "vitest";

import {
  AutoMovieRenderInspection,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderSectionLayer,
} from "../../index";
import { InspectionScene } from "../test/render/InspectionScene";
import { readSectionLayers } from "./readSectionLayers";

function surface(layer: string, geometry: THREE.BufferGeometry, x: number = 0): IAutoMovieRenderSectionLayer {
  geometry.translate(x, 0, 0);
  return { layer, positions: geometry.getAttribute("position").array, indices: geometry.getIndex()!.array };
}

function linesOf(marks: readonly IAutoMovieMark[]): { kind: string; points: number[][]; closed: boolean }[] {
  return marks.flatMap(({ kind, shape }: IAutoMovieMark) => shape.type !== "polyline" ? [] : [{
    kind, closed: shape.closed,
    points: Array.from({ length: shape.points.length / 3 }, (_: unknown, i: number): number[] =>
      shape.points.slice(3 * i, 3 * i + 3)),
  }]);
}

function crossingsOf(marks: readonly IAutoMovieMark[]): number[][] {
  return marks.flatMap(({ kind, shape }: IAutoMovieMark): number[][] =>
    kind === "section-crossing" && shape.type === "points" ? [[...shape.points]] : []);
}

const level: IAutoMovieSectionPlane = { point: { x: 0, y: 0.1, z: 0 }, normal: { x: 0, y: 1, z: 0 } };

describe("markSectionLayers", (): void => {
  test("cuts a cube by the plane across its diagonal into one regular hexagon", (): void => {
    const marks: IAutoMovieMark[] = AutoMovieRenderInspection.markSectionLayers({
      section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 2, y: 2, z: 2 } },
      layers: [surface("cube", new THREE.BoxGeometry(1, 1, 1))],
    });
    assert.equal(marks.length, 1);
    const [{ points, closed }] = linesOf(marks) as [ReturnType<typeof linesOf>[number]];
    assert.ok(closed);
    // A triangulated face adds a point where the plane meets its diagonal.
    const corners: number[][] = points.filter((point: number[]): boolean =>
      point.some((value: number): boolean => nclose(value, 0, 1e-6)));
    assert.equal(corners.length, 6);
    corners.forEach((point: number[], i: number): void => {
      const next: number[] = corners[(i + 1) % 6]!;
      assert.ok(nclose(AutoMovieGeometryMath.hypot(point[0]! - next[0]!, point[1]! - next[1]!, point[2]! - next[2]!), Math.SQRT1_2, 1e-6));
      assert.ok(nclose(point[0]! + point[1]! + point[2]!, 0, 1e-9));
    });
  });

  test("gives each of twelve nested spheres a closed contour in a colour of its own", (): void => {
    const marks: IAutoMovieMark[] = AutoMovieRenderInspection.markSectionLayers({
      section: { point: { x: 0, y: 0.03, z: 0 }, normal: { x: 1, y: 2, z: 0.5 } },
      layers: Array.from({ length: 12 }, (_: unknown, i: number) =>
        surface(`shell-${i}`, new THREE.SphereGeometry(1 + i / 10, 24, 16))),
    });
    assert.equal(marks.length, 12);
    assert.ok(linesOf(marks).every(({ closed }): boolean => closed));
    assert.equal(new Set(marks.map(({ color }: IAutoMovieMark): number => color)).size, 12);
  });

  test("flags the two places where two spheres pass through each other", (): void => {
    const crossings: number[][] = crossingsOf(AutoMovieRenderInspection.markSectionLayers({
      section: { point: { x: 0, y: 0, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
      layers: [
        surface("left", new THREE.SphereGeometry(1, 64, 33)),
        surface("right", new THREE.SphereGeometry(1, 64, 33), 1),
      ],
    })).sort((a: number[], b: number[]): number => a[2]! - b[2]!);
    assert.equal(crossings.length, 2);
    crossings.forEach((point: number[], i: number): void => {
      assert.ok(nclose(point[0]!, 0.5, 0.01));
      assert.ok(nclose(point[2]!, (i === 0 ? -1 : 1) * Math.sqrt(0.75), 0.01));
    });
  });

  test("leaves an open surface open and says nothing where the plane misses", (): void => {
    const sheet: IAutoMovieRenderSectionLayer = surface("sheet", new THREE.PlaneGeometry(2, 2));
    const [line] = linesOf(AutoMovieRenderInspection.markSectionLayers({ section: level, layers: [sheet] }));
    assert.equal(line!.closed, false);
    assert.deepEqual(AutoMovieRenderInspection.markSectionLayers({
      section: { point: { x: 0, y: 5, z: 0 }, normal: { x: 0, y: 1, z: 0 } }, layers: [sheet],
    }), []);
  });
});

describe("the layers of a request", (): void => {
  /** A unit body and a coat that leaves it through its side at x = 0.5. */
  function outfit(): { scene: THREE.Scene; hero: THREE.Group } {
    const hero: THREE.Group = new THREE.Group();
    hero.name = "hero";
    const body: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    body.name = "body";
    hero.add(body);
    const coat: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.5));
    coat.name = "soft:hero:coat";
    coat.position.x = 0.5;
    return { scene: InspectionScene.scene(hero, coat), hero };
  }

  test("cuts the drawn scene again at every update and leaves its lines whole", (): void => {
    const { scene, hero } = outfit();
    const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene,
      request: InspectionScene.ask({ section: level, layers: ["hero/**", "soft:hero:coat"], label: ["section/**"] }),
    });
    const kinds = (): string[] => handle.selected.filter((path: string): boolean => path.startsWith("section"));
    assert.deepEqual(kinds(), [
      "section/hero/**", "section/soft:hero:coat",
      "section-crossing/hero/**/soft:hero:coat/0", "section-crossing/hero/**/soft:hero:coat/1",
    ]);
    // The plane removes what is above it, never the lines that lie in it.
    for (const line of InspectionScene.strokes(scene))
      assert.deepEqual(InspectionScene.material(line).clippingPlanes ?? [], []);
    const at: number[][] = InspectionScene.dots(scene)
      .flatMap((dots: THREE.Points) => InspectionScene.points(dots))
      .map(({ at: point }): number[] => point)
      .sort((a: number[], b: number[]): number => a[2]! - b[2]!);
    InspectionScene.close("crossings", at.flat(), [0.5, 0.1, -0.25, 0.5, 0.1, 0.25]);
    hero.position.x = -2;
    handle.update();
    assert.deepEqual(kinds(), ["section/hero/**", "section/soft:hero:coat"]);
    handle.restore();
    assert.equal(scene.children.length, 2);
  });

  test("follows copies and what joins later, and refuses a layer that draws nothing", (): void => {
    const { scene } = outfit();
    const posts: THREE.InstancedMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.1, 1, 0.1), new THREE.MeshBasicMaterial(), 3);
    posts.name = "fence";
    for (let i: number = 0; i < 3; ++i) posts.setMatrixAt(i, new THREE.Matrix4().makeTranslation(3 + i, 0, 0));
    scene.add(posts);
    const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
      scene, request: InspectionScene.ask({ section: level, layers: ["fence"] }),
    });
    const count = (): number => handle.legend.find(({ label }): boolean => label === "section of fence")!.count;
    assert.equal(count(), 3);
    const gate: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 0.1));
    gate.name = "fence";
    gate.position.x = 6;
    scene.add(gate);
    handle.update();
    assert.equal(count(), 4);
    handle.restore();

    for (const [request, message] of [
      [{ section: level, layers: ["coat"] }, /section layer "coat" selects no drawn mesh/u],
      [{ section: level, layers: ["fence"], hide: ["fence"] }, /section layer "fence" selects no drawn mesh/u],
      [{ layers: ["fence"] }, /layers need a section/u],
    ] satisfies [Parameters<typeof InspectionScene.ask>[0], RegExp][])
      assert.throws(() => AutoMovieRenderInspection.apply({ scene, request: InspectionScene.ask(request) }), message);
  });

  test("skips posing vertices of rigid meshes whose world bounds miss the section plane", (): void => {
    const nearBox: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    nearBox.name = "near";
    const farMeshes: THREE.Mesh[] = Array.from({ length: 20 }, (_, i): THREE.Mesh => {
      const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
      mesh.name = `far-${i}`;
      mesh.position.set(i * 2, 50, 0);
      return mesh;
    });
    const scene: THREE.Scene = InspectionScene.scene(nearBox, ...farMeshes);
    const getVertexSpy = vi.spyOn(THREE.Mesh.prototype, "getVertexPosition");
    try {
      const handle: IAutoMovieRenderInspectionHandle = AutoMovieRenderInspection.apply({
        scene,
        request: InspectionScene.ask({ section: level, layers: ["**"] }),
      });
      try {
        // Only nearBox (24 vertices) crosses y = 0.1; the 20 meshes at y = 50 are rejected by bounds.
        assert.equal(getVertexSpy.mock.calls.length, 24);
      } finally {
        handle.restore();
      }
    } finally {
      getVertexSpy.mockRestore();
    }
  });

  test("Transform posed section vertices once across matching patterns", (): void => {
    for (const patternCount of [8, 16]) {
      const geo: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
      const vertexCount: number = geo.getAttribute("position").count;
      const mesh: THREE.Mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
      mesh.name = "shared-prop";
      mesh.position.set(1, 0, -0.5);
      const hidden: THREE.Mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
      hidden.name = "hidden-prop";
      hidden.visible = false;
      const scene: THREE.Scene = InspectionScene.scene(mesh, hidden);
      scene.updateMatrixWorld(true);

      // Count world-matrix element[0] reads: each Vector3.applyMatrix4 reads m.elements[0] once.
      let transformCalls: number = 0;
      const origElements = mesh.matrixWorld.elements;
      mesh.matrixWorld.elements = new Proxy(origElements, {
        get(target, prop, receiver): unknown {
          if (prop === "0") ++transformCalls;
          return Reflect.get(target, prop, receiver);
        },
      }) as unknown as typeof origElements;

      // Distinct wildcard patterns that all select `shared-prop`.
      const patterns: Set<string> = new Set(
        Array.from({ length: patternCount }, (_, i: number) =>
          i === 0 ? "shared-prop" : `${"*".repeat(i)}shared-prop`),
      );
      try {
        const layers = readSectionLayers(scene, patterns, () => false, level);
        assert.equal(layers.length, patternCount);
        // Exactly V transforms (plus 1 for boxCrossesPlane = V + 1), NOT patternCount * V.
        assert.ok(
          transformCalls <= vertexCount + 2,
          `expected <= ${vertexCount + 2} transforms for ${patternCount} patterns, got ${transformCalls}`,
        );
        assert.ok(patternCount * vertexCount > transformCalls);

        // Separate output arrays and exact agreement with an independent single-pattern read.
        const single = readSectionLayers(scene, new Set(["shared-prop"]), () => false, level)[0]!;
        for (const layer of layers) {
          assert.deepEqual(layer.positions, single.positions);
          assert.deepEqual(layer.indices, single.indices);
        }
        assert.notStrictEqual(layers[0]!.positions, layers[1]!.positions);
        assert.notStrictEqual(layers[0]!.indices, layers[1]!.indices);

        // Indexed drawRange is respected.
        geo.setDrawRange(0, 6);
        const ranged = readSectionLayers(scene, new Set(["shared-prop"]), () => false, level)[0]!;
        assert.equal(ranged.indices.length, 6);
        geo.setDrawRange(0, Infinity);

        // Hidden mesh triggers layer-match error.
        assert.throws(
          () => readSectionLayers(scene, new Set(["hidden-prop"]), () => false, level),
          /selects no drawn mesh/u,
        );

        // Posed exception propagates cleanly.
        const origGetVertex = mesh.getVertexPosition.bind(mesh);
        mesh.getVertexPosition = (): never => {
          throw new Error("pose read failure");
        };
        assert.throws(
          () => readSectionLayers(scene, new Set(["shared-prop"]), () => false, level),
          /pose read failure/u,
        );
        mesh.getVertexPosition = origGetVertex;
      } finally {
        geo.dispose();
        (mesh.material as THREE.Material).dispose();
        (hidden.material as THREE.Material).dispose();
      }
    }
  });
});
