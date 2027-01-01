import type {
  IAutoMovieColor,
  IAutoMovieFont,
  IAutoMovieModel,
  IAutoMovieSurfaceGraphic,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildSurfaceGraphicKey } from "./buildSurfaceGraphicKey";
import { prepare } from "./prepare";
import { prepareSharedGraphicLayers } from "./prepareSharedGraphicLayers";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";

const gray: IAutoMovieColor = { r: 0.5, g: 0.5, b: 0.5, a: null, hex: null };
const red: IAutoMovieColor = { r: 1, g: 0, b: 0, a: null, hex: null };

/** A board with one lit digit segment, which stands where the reading is. */
function reading(digit: number): IAutoMovieSurfaceGraphic {
  return {
    emission: { kind: "emissive", luminance: 100 },
    background: { r: 0, g: 0, b: 0, a: null, hex: null },
    layers: [
      { kind: "rect", color: gray, x: 0, y: 0, width: 1, height: 1 },
      { kind: "rect", color: red, x: 0.1 * digit, y: 0.25, width: 0.05, height: 0.5 },
    ],
  };
}

function build(
  graphic: IAutoMovieSurfaceGraphic,
  owned: { dispose(): void }[],
  shared?: ReturnType<typeof prepareSharedGraphicLayers>,
): THREE.Group {
  const result: ReturnType<typeof buildSurfaceGraphicKey> = buildSurfaceGraphicKey({
    ...(shared === undefined ? {} : { shared }),
    graphic,
    path: "$input.graphic",
    width: 2,
    depth: 1,
    image: (): undefined => undefined,
    font: (id: string): IAutoMovieFont => {
      throw new Error(`font ${id}`);
    },
    feed: (): THREE.Texture => {
      throw new Error("No layer is a feed.");
    },
    owned,
  });
  assert.ok(result.success);
  return result.value;
}

/** What a group draws, in the order of the draws. */
function picture(group: THREE.Object3D): string[] {
  return group.children
    .map((child: THREE.Object3D): string => {
      assert.ok(child instanceof THREE.Mesh);
      const material: THREE.MeshBasicMaterial = child.material;
      return JSON.stringify([
        child.renderOrder,
        material.colorWrite,
        material.color.getHex(),
        Array.from((child.geometry as THREE.BufferGeometry).getAttribute("position").array),
      ]);
    })
    .sort();
}

/** Every draw-relevant mesh, material, geometry and draw-range field, ordered by render order. */
function completePicture(group: THREE.Object3D): string[] {
  return group.children
    .map((child: THREE.Object3D): string => {
      assert.ok(child instanceof THREE.Mesh);
      const geometry = child.geometry as THREE.BufferGeometry;
      const material = child.material as THREE.MeshBasicMaterial;
      const attribute = (name: string): number[] | null => {
        const found = geometry.getAttribute(name);
        return found === undefined ? null : Array.from(found.array);
      };
      return JSON.stringify({
        renderOrder: child.renderOrder,
        drawRange: [geometry.drawRange.start, geometry.drawRange.count],
        colorWrite: material.colorWrite,
        transparent: material.transparent,
        depthWrite: material.depthWrite,
        depthTest: material.depthTest,
        opacity: material.opacity,
        alphaTest: material.alphaTest,
        side: material.side,
        color: material.color.getHex(),
        map: material.map === null ? null : material.map.uuid,
        positions: attribute("position"),
        normals: attribute("normal"),
        uvs: attribute("uv"),
        indices: geometry.index === null ? null : Array.from(geometry.index.array),
        vertexColors: material.vertexColors,
        blending: material.blending,
      });
    })
    .sort((left, right): number => {
      const a = JSON.parse(left) as { renderOrder: number };
      const b = JSON.parse(right) as { renderOrder: number };
      return a.renderOrder - b.renderOrder || left.localeCompare(right);
    });
}

function buildResult(
  graphic: IAutoMovieSurfaceGraphic,
  owned: { dispose(): void }[],
  shared?: ReturnType<typeof prepareSharedGraphicLayers>,
): ReturnType<typeof buildSurfaceGraphicKey> {
  return buildSurfaceGraphicKey({
    ...(shared === undefined ? {} : { shared }),
    graphic,
    path: "$input.graphic",
    width: 2,
    depth: 1,
    image: (): undefined => undefined,
    font: (): undefined => undefined,
    feed: (): THREE.Texture => {
      throw new Error("No layer is a feed.");
    },
    owned,
  });
}

describe("prepareSharedGraphicLayers", (): void => {
  test("builds a layer that keys have in common once and draws each key as a fresh one", (): void => {
    for (const count of [4, 8]) {
      const graphics: IAutoMovieSurfaceGraphic[] = Array.from(
        { length: count },
        (_, digit): IAutoMovieSurfaceGraphic => reading(digit),
      );
      const owned: { dispose(): void }[] = [];
      const shared: ReturnType<typeof prepareSharedGraphicLayers> = prepareSharedGraphicLayers();
      const groups: THREE.Group[] = graphics.map((graphic): THREE.Group => build(graphic, owned, shared));
      const place: (group: THREE.Group) => void = shared.finish();
      const meshes = (): number => groups.reduce((sum, group): number => sum + group.children.length, 0);
      // The face, the digit and their seals for each key, and one board with its seal.
      assert.equal(meshes(), 4 * count + 2);
      const board: THREE.Object3D = groups[0]!.children[1]!;
      for (const key of [...graphics.keys(), ...[...graphics.keys()].reverse(), 0, 2, 2]) {
        place(groups[key]!);
        assert.deepEqual(picture(groups[key]!), picture(build(graphics[key]!, [])));
        assert.ok(groups[key]!.children.includes(board));
        assert.equal(meshes(), 4 * count + 2);
      }
      for (const resource of owned) resource.dispose();
    }
  });

  test("rebuilds only changed digit layers, matches complete redraw data and preserves ordered findings", (): void => {
    for (const count of [4, 8]) {
      const graphics: IAutoMovieSurfaceGraphic[] = Array.from(
        { length: count },
        (_, digit): IAutoMovieSurfaceGraphic => reading(digit),
      );
      const owned: { dispose(): void }[] = [];
      const shared: ReturnType<typeof prepareSharedGraphicLayers> = prepareSharedGraphicLayers();
      const groups: THREE.Group[] = [];
      const perKey: number[] = [];
      for (const graphic of graphics) {
        const before: number = owned.length;
        groups.push(build(graphic, owned, shared));
        perKey.push(owned.length - before);
      }
      // Each key owns face, digit and seal resources (3), while only the first builds the board (3 more).
      assert.deepEqual(perKey, [9, ...Array<number>(count - 1).fill(6)]);
      const sharedTotal: number = owned.length;
      assert.equal(sharedTotal, 9 + 6 * (count - 1));

      // Complete unshared redraw owns nine resources per key.
      const unshared: { dispose(): void }[] = [];
      for (const graphic of graphics) build(graphic, unshared);
      assert.equal(unshared.length, 9 * count);
      assert.ok(sharedTotal < unshared.length);

      const place: (group: THREE.Group) => void = shared.finish();
      for (const key of [...graphics.keys(), ...[...graphics.keys()].reverse()]) {
        place(groups[key]!);
        const freshGroup = build(graphics[key]!, []);
        assert.deepEqual(completePicture(groups[key]!), completePicture(freshGroup));
        const colorOrders = (group: THREE.Group): number[] =>
          group.children
            .filter((child): child is THREE.Mesh => child instanceof THREE.Mesh)
            .filter((child) => (child.material as THREE.MeshBasicMaterial).colorWrite)
            .map((child) => child.renderOrder)
            .sort((a, b) => a - b);
        assert.deepEqual(colorOrders(groups[key]!), colorOrders(freshGroup));
        const ordered = completePicture(groups[key]!).map(
          (entry) => (JSON.parse(entry) as { renderOrder: number }).renderOrder,
        );
        assert.deepEqual(ordered, [...ordered].sort((a, b) => a - b));
      }
      for (const resource of [...owned, ...unshared]) resource.dispose();
    }

    // Prime board reuse, then submit multiple distinguishable faults and compare their full order.
    const board = reading(1).layers[0]!;
    const primed: IAutoMovieSurfaceGraphic = {
      ...reading(1),
      layers: [
        board,
        reading(1).layers[1]!,
        { kind: "rect", color: gray, x: 0.4, y: 0.4, width: 0.2, height: 0.2 },
      ],
    };
    const malformed: IAutoMovieSurfaceGraphic = {
      ...reading(1),
      layers: [
        board,
        { kind: "text", color: red, text: "Hi", font: "missingA", size: 0.125, x: 0, y: 0, width: 0.5, height: 0.5 },
        { kind: "text", color: red, text: "No room", size: 0.125, x: 0, y: 0, width: 0, height: 0.5 },
      ],
    };
    const primeOwned: { dispose(): void }[] = [];
    const shared = prepareSharedGraphicLayers();
    const prime = buildResult(primed, primeOwned, shared);
    assert.ok(prime.success);
    const ownedShared: { dispose(): void }[] = [];
    const ownedFresh: { dispose(): void }[] = [];
    const withShared = buildResult(malformed, ownedShared, shared);
    const fresh = buildResult(malformed, ownedFresh);
    assert.equal(withShared.success, false);
    assert.equal(fresh.success, false);
    assert.deepEqual(withShared.warnings, fresh.warnings);
    assert.deepEqual(withShared.errors, fresh.errors);
    assert.ok(withShared.errors.length >= 2);
    assert.deepEqual(
      withShared.errors.map(({ path }) => path),
      [
        "$input.graphic.layers[1].font",
        "$input.graphic.layers[1].text",
        "$input.graphic.layers[2].width",
      ],
    );
    assert.equal(ownedFresh.length - ownedShared.length, 3);
    for (const resource of [...primeOwned, ...ownedShared, ...ownedFresh])
      resource.dispose();
  });

  test("hides a screen and shows it again with the meshes it had", async (): Promise<void> => {
    const identity: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const model: IAutoMovieModel = {
      id: "kiosk",
      name: null,
      origin: "generated",
      parts: [],
      body: null,
      materials: [],
      asset: null,
      affordances: [{ id: "screen", frame: identity, extent: null, width: 2, depth: 1 }],
    };
    const prop: IAutoMovieRenderModelObject = { object: new THREE.Group(), bones: new Map(), parts: new Map() };
    const graphics: IAutoMovieSurfaceGraphic[] = [reading(1), reading(7)];
    const prepared: Awaited<ReturnType<typeof prepare>> = await prepare({
      shot: {
        id: "test",
        surfaceGraphics: [{ node: "booth", surface: "screen", keys: graphics.map((graphic, time) => ({ time, graphic })) }],
      },
      scene: { nodes: [{ id: "booth", model: "kiosk", transform: identity, motion: null, pose: null }] },
      models: [model],
      resolveNode: (): IAutoMovieRenderModelObject => prop,
    });
    assert.ok(prepared.success);
    const root: THREE.Object3D | undefined = prop.object.children.find(
      (child): boolean => child.userData[SURFACE_GRAPHIC_KEY] === true,
    );
    assert.ok(root !== undefined);
    const show = (key: number | null): void =>
      prepared.value.apply({
        shotId: "test",
        surfaceGraphics: key === null ? [] : [{ node: "booth", surface: "screen", key, graphic: graphics[key]! }],
      });
    const visible = (): boolean[] => root.children.map((group): boolean => group.visible);

    show(1);
    const held: THREE.Object3D[] = [...root.children[1]!.children];
    const drawn: string[] = picture(root.children[1]!);
    const complete: string[] = completePicture(root.children[1]!);
    const stats = (group: THREE.Object3D): {
      readonly bytes: number;
      readonly bufferCount: number;
      readonly buffers: ReadonlySet<object>;
      readonly geometries: ReadonlySet<object>;
      readonly ranges: number[][];
      readonly normals: number[];
      readonly versions: number;
      readonly updateRanges: number;
      readonly meshes: number;
    } => {
      const buffers: Set<object> = new Set();
      const geometries: Set<object> = new Set();
      const ranges: number[][] = [];
      const normals: number[] = [];
      let versions: number = 0;
      let updateRanges: number = 0;
      let meshes: number = 0;
      for (const child of group.children) {
        assert.ok(child instanceof THREE.Mesh);
        ++meshes;
        const geometry = child.geometry as THREE.BufferGeometry;
        geometries.add(geometry);
        for (const [name, attribute] of Object.entries(geometry.attributes)) {
          const array = attribute.array as Float32Array;
          buffers.add(array);
          versions += (attribute as { readonly version?: number }).version ?? 0;
          updateRanges += (attribute as { readonly updateRanges?: readonly unknown[] }).updateRanges?.length ?? 0;
          if (name === "normal") normals.push(...Array.from(array));
        }
        if (geometry.index !== null) {
          buffers.add(geometry.index.array);
          versions += geometry.index.version;
          updateRanges += (geometry.index as { readonly updateRanges?: readonly unknown[] }).updateRanges?.length ?? 0;
        }
        ranges.push([geometry.drawRange.start, geometry.drawRange.count]);
      }
      let bytes: number = 0;
      for (const buffer of buffers)
        bytes += (buffer as { readonly byteLength: number }).byteLength;
      return {
        bytes,
        bufferCount: buffers.size,
        buffers,
        geometries,
        ranges,
        normals,
        versions,
        updateRanges,
        meshes,
      };
    };
    const sameShape = (
      actual: ReturnType<typeof stats>,
      expected: ReturnType<typeof stats>,
    ): void => {
      assert.equal(actual.bytes, expected.bytes);
      assert.equal(actual.bufferCount, expected.bufferCount);
      assert.equal(actual.meshes, expected.meshes);
      assert.deepEqual(actual.ranges, expected.ranges);
      assert.deepEqual(actual.normals, expected.normals);
      assert.equal(actual.versions, expected.versions);
      assert.equal(actual.updateRanges, expected.updateRanges);
    };
    const freshOne = build(graphics[1]!, []);
    assert.deepEqual(complete, completePicture(freshOne));
    const heldStats = stats(root.children[1]!);
    sameShape(heldStats, stats(freshOne));
    assert.equal(heldStats.versions, 0);
    assert.equal(heldStats.updateRanges, 0);
    let released: number = 0;
    for (const mesh of held)
      (mesh as THREE.Mesh).geometry.addEventListener("dispose", (): void => {
        ++released;
      });
    show(null);
    assert.deepEqual(visible(), [false, false]);
    show(1);
    assert.deepEqual(visible(), [false, true]);
    assert.deepEqual(root.children[1]!.children, held);
    assert.deepEqual(picture(root.children[1]!), drawn);
    assert.deepEqual(completePicture(root.children[1]!), complete);
    const revealed = stats(root.children[1]!);
    sameShape(revealed, heldStats);
    assert.deepEqual([...revealed.buffers], [...heldStats.buffers]);
    assert.deepEqual([...revealed.geometries], [...heldStats.geometries]);
    assert.equal(released, 0);
    // Change one display digit, then undo back to the first key; both match fresh redraw data.
    show(0);
    assert.deepEqual(visible(), [true, false]);
    const freshZero = build(graphics[0]!, []);
    assert.deepEqual(completePicture(root.children[0]!), completePicture(freshZero));
    sameShape(stats(root.children[0]!), stats(freshZero));
    show(null);
    show(1);
    assert.deepEqual(visible(), [false, true]);
    assert.deepEqual(root.children[1]!.children, held);
    assert.equal(released, 0);
    show(0);
    assert.deepEqual(completePicture(root.children[0]!), completePicture(freshZero));
    prepared.value.dispose();
  });
});
