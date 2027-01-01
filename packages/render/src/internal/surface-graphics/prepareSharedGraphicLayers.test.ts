import type {
  IAutoMovieColor,
  IAutoMovieFilmShading,
  IAutoMovieFont,
  IAutoMovieModel,
  IAutoMovieSurfaceGraphic,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmIndirectRenderer } from "../../scene/lighting/IAutoMovieRenderFilmIndirectRenderer";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { createFilmIndirectStage } from "../film-compositing/createFilmIndirectStage";
import { prepareFilmIndirectProbes } from "../film-compositing/prepareFilmIndirectProbes";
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

function createProbeMock(): {
  readonly renderer: IAutoMovieRenderFilmIndirectRenderer;
  readonly renders: () => number;
  readonly readbacks: () => number;
} {
  let activeTarget: THREE.WebGLRenderTarget | null = null;
  let storage: Float32Array = new Float32Array(0);
  let targetWidth: number = 0;
  let targetHeight: number = 0;
  let renders: number = 0;
  let readbacks: number = 0;
  const clearColor: THREE.Color = new THREE.Color();
  const renderer: IAutoMovieRenderFilmIndirectRenderer = {
    capabilities: { maxTextureSize: 64 },
    shadowMap: { enabled: false, autoUpdate: false },
    autoClear: true,
    toneMapping: THREE.NoToneMapping,
    toneMappingExposure: 1,
    getRenderTarget: (): THREE.WebGLRenderTarget | null => activeTarget,
    setRenderTarget: (next: THREE.WebGLRenderTarget | null): void => {
      activeTarget = next;
      if (
        next !== null &&
        (next.width !== targetWidth || next.height !== targetHeight)
      ) {
        targetWidth = next.width;
        targetHeight = next.height;
        storage = new Float32Array(targetWidth * targetHeight * 4);
      }
    },
    getClearColor: (target: THREE.Color): THREE.Color => target.copy(clearColor),
    getClearAlpha: (): number => 0,
    setClearColor: (_color: THREE.ColorRepresentation, _alpha?: number): void => {},
    clear: (): void => {
      storage.fill(0);
    },
    render: (scene: THREE.Object3D, camera: THREE.Camera): void => {
      ++renders;
      if (activeTarget === null) return;
      const viewport: THREE.Vector4 = activeTarget.viewport;
      const vx: number = Math.round(viewport.x);
      const vy: number = Math.round(viewport.y);
      const vw: number = Math.round(viewport.z);
      const vh: number = Math.round(viewport.w);
      const back: boolean =
        scene instanceof THREE.Scene && scene.overrideMaterial !== null;
      const face: number = Math.floor(vx / vw);
      let energy: number = 0;
      let layerObjects: number = 0;
      scene.traverseVisible((object: THREE.Object3D): void => {
        if (!camera.layers.test(object.layers)) return;
        if (object instanceof THREE.Light) energy += object.intensity;
        if (object instanceof THREE.Mesh) ++layerObjects;
      });
      const gain: number = 1 + energy + 0.01 * layerObjects;
      for (let j: number = 0; j < vh; ++j)
        for (let i: number = 0; i < vw; ++i) {
          const offset: number = ((vy + j) * targetWidth + (vx + i)) * 4;
          storage[offset] = back
            ? 0
            : (0.25 + 0.1 * camera.position.x + 0.03 * face + 0.001 * i) *
              gain;
          storage[offset + 1] = back
            ? 0
            : (0.5 + 0.1 * camera.position.y + 0.02 * face + 0.001 * j) *
              gain;
          storage[offset + 2] = back
            ? 0
            : (0.75 + 0.1 * camera.position.z + 0.01 * face) * gain;
          storage[offset + 3] = 1;
        }
    },
    readRenderTargetPixels: (
      target: THREE.WebGLRenderTarget,
      x: number,
      y: number,
      width: number,
      height: number,
      buffer: Float32Array,
    ): void => {
      ++readbacks;
      assert.equal(target, activeTarget);
      for (let row: number = 0; row < height; ++row) {
        const source: number = ((y + row) * targetWidth + x) * 4;
        buffer.set(
          storage.subarray(source, source + width * 4),
          row * width * 4,
        );
      }
    },
  };
  return {
    renderer,
    renders: (): number => renders,
    readbacks: (): number => readbacks,
  };
}

describe("prepareSharedGraphicLayers", (): void => {
  test("shares reordered board fields without moving the depth seal past the digit", (): void => {
    const owned: { dispose(): void }[] = [];
    const shared = prepareSharedGraphicLayers();
    const first = reading(1);
    const next = reading(2);
    const second: IAutoMovieSurfaceGraphic = {
      ...next,
      layers: [
        { width: 1, height: 1, y: 0, x: 0, color: gray, kind: "rect" },
        next.layers[1]!,
      ],
    };
    try {
      const a = build(first, owned, shared);
      const board = a.children[1]!;
      const b = build(second, owned, shared);
      const place = shared.finish();
      for (const [group, graphic] of [[b, second], [a, first], [b, second]] as const) {
        place(group);
        assert.equal(group.children[1], board);
        const fresh = build(graphic, owned);
        assert.deepEqual(completePicture(group), completePicture(fresh));
        const sequence = (key: THREE.Group) => key.children.map((node) => {
          assert.ok(node instanceof THREE.Mesh);
          return [node.renderOrder, node.material.colorWrite, Array.from(node.geometry.getAttribute("position").array)];
        });
        assert.deepEqual(sequence(group), sequence(fresh));
      }
    } finally {
      for (const item of owned) item.dispose();
    }
  });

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

    const probeScene = new THREE.Scene();
    const probeBox = new THREE.Mesh(
      new THREE.BoxGeometry(4, 4, 4),
      new THREE.MeshBasicMaterial(),
    );
    probeBox.layers.set(1);
    const probeLight = new THREE.PointLight(0xffffff, 1);
    probeLight.layers.set(1);
    probeScene.add(prop.object, probeBox, probeLight);
    const probeMock = createProbeMock();
    const probeRenderer: IAutoMovieRenderFilmIndirectRenderer =
      probeMock.renderer;
    const probeStage = createFilmIndirectStage();
    let probes: IAutoMovieFilmShading.IProbes = {
      min: { x: 0, y: 0, z: 0 },
      max: { x: 1, y: 0, z: 0 },
      spacing: 1,
      layer: 1,
      revision: "0",
    };
    const staticLayers = new THREE.Layers();
    staticLayers.set(1);
    const assertDisplayOffStaticLayer = (): void => {
      root.traverseVisible((object: THREE.Object3D): void => {
        if (object instanceof THREE.Mesh)
          assert.equal(staticLayers.test(object.layers), false);
      });
    };
    const assertFreshBake = (): void => {
      const fresh = createProbeMock();
      const freshStage = createFilmIndirectStage();
      prepareFilmIndirectProbes(freshStage, fresh.renderer, probeScene, probes);
      assert.equal(fresh.renders(), 24);
      assert.ok(fresh.readbacks() > 0);
      assert.deepEqual(freshStage.probes!.volume, probeStage.probes!.volume);
      freshStage.probes!.texture.dispose();
    };
    show(0);
    assertDisplayOffStaticLayer();
    prepareFilmIndirectProbes(probeStage, probeRenderer, probeScene, probes);
    assert.equal(probeMock.renders(), 24);
    assert.equal(probeMock.readbacks(), 2);
    assertFreshBake();
    let probeTexture = probeStage.probes!.texture;
    const stats = (group: THREE.Object3D): {
      readonly bytes: number;
      readonly bufferCount: number;
      readonly buffers: ReadonlySet<object>;
      readonly geometries: ReadonlySet<object>;
      readonly ranges: string[];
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
        ranges: ranges.map(([start, count]) => `${start}:${count}`).sort(),
        normals: normals.sort((a, b) => a - b),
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
    interface ISnapshot {
      readonly children: THREE.Object3D[];
      readonly stats: ReturnType<typeof stats>;
      readonly complete: string[];
      readonly drawn: string[];
    }
    const freshGroups: Map<number, THREE.Group> = new Map([
      [0, build(graphics[0]!, [])],
      [1, build(graphics[1]!, [])],
    ]);
    const snapshots: Map<number, ISnapshot> = new Map();
    const capture = (key: number): void => {
      const group = root.children[key]!;
      const snapshot: ISnapshot = {
        children: [...group.children],
        stats: stats(group),
        complete: completePicture(group),
        drawn: picture(group),
      };
      snapshots.set(key, snapshot);
      const fresh: THREE.Group = freshGroups.get(key)!;
      assert.deepEqual(snapshot.complete, completePicture(fresh));
      sameShape(snapshot.stats, stats(fresh));
      assert.equal(snapshot.stats.versions, 0);
      assert.equal(snapshot.stats.updateRanges, 0);
    };
    show(0);
    capture(0);
    show(1);
    capture(1);
    const sharedChildren: THREE.Object3D[] = snapshots.get(0)!.children.filter(
      (child) => snapshots.get(1)!.children.includes(child),
    );
    assert.ok(sharedChildren.length > 0);
    let released: number = 0;
    for (const key of [0, 1])
      for (const child of snapshots.get(key)!.children)
        if (child instanceof THREE.Mesh)
          child.geometry.addEventListener("dispose", (): void => {
            ++released;
          });
    const checkVisible = (key: number): void => {
      assert.deepEqual(visible(), [key === 0, key === 1]);
      const group: THREE.Object3D = root.children[key]!;
      const snapshot: ISnapshot = snapshots.get(key)!;
      assert.equal(group.children.length, snapshot.children.length);
      for (const [index, child] of snapshot.children.entries())
        assert.equal(group.children[index], child);
      assert.deepEqual(picture(group), snapshot.drawn);
      assert.deepEqual(completePicture(group), snapshot.complete);
      const current = stats(group);
      sameShape(current, snapshot.stats);
      assert.equal(current.buffers.size, snapshot.stats.buffers.size);
      for (const buffer of snapshot.stats.buffers)
        assert.ok(current.buffers.has(buffer));
      assert.equal(current.geometries.size, snapshot.stats.geometries.size);
      for (const geometry of snapshot.stats.geometries)
        assert.ok(current.geometries.has(geometry));
      assert.equal(current.versions, 0);
      assert.equal(current.updateRanges, 0);
      for (const shared of sharedChildren)
        assert.ok(group.children.includes(shared));
    };
    const transition = (
      key: number | null,
      litRevision: boolean = false,
    ): void => {
      show(key);
      assertDisplayOffStaticLayer();
      if (key === null) assert.deepEqual(visible(), [false, false]);
      const priorVolume = probeStage.probes!.volume;
      if (litRevision) {
        probeLight.intensity = 2;
        probes = { ...probes, revision: "1" };
      }
      const beforeRenders: number = probeMock.renders();
      const beforeReadbacks: number = probeMock.readbacks();
      prepareFilmIndirectProbes(probeStage, probeRenderer, probeScene, probes);
      assert.equal(
        probeMock.renders() - beforeRenders,
        litRevision ? 24 : 0,
      );
      assert.equal(
        probeMock.readbacks() - beforeReadbacks,
        litRevision ? 2 : 0,
      );
      if (litRevision) {
        assert.notEqual(probeStage.probes!.texture, probeTexture);
        assert.notDeepEqual(probeStage.probes!.volume, priorVolume);
        probeTexture = probeStage.probes!.texture;
      } else {
        assert.equal(probeStage.probes!.texture, probeTexture);
        assert.equal(probeStage.probes!.volume, priorVolume);
      }
      assertFreshBake();
    };
    show(0);
    transition(0);
    transition(1);
    checkVisible(1);
    transition(null);
    transition(1);
    checkVisible(1);
    transition(0);
    checkVisible(0);
    transition(1, true);
    checkVisible(1);
    transition(1);
    assert.equal(released, 0);
    prepared.value.dispose();
  });
});
