import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { AutoMovieRenderMaterial } from "../../scene/material/AutoMovieRenderMaterial";
import { stockOpaqueDepthMaterial } from "../camera-inspection/stockOpaqueDepthMaterial";
import { observePlacedSceneCollisions } from "../inspection-identity/observePlacedSceneCollisions";
import type { IFilmProductionCollisionCache } from "../production-admission/IFilmProductionCollisionCache";
import { SETTLED_COLLISION_LIMITS } from "../production-admission/SETTLED_COLLISION_LIMITS";
import { createFilmProductionCollisionCache } from "../production-admission/createFilmProductionCollisionCache";
import { inspectFilmProduction } from "../production-admission/inspectFilmProduction";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { bindCollisionAssembly } from "./bindCollisionAssembly";
import { bindCollisionCapsules } from "./bindCollisionCapsules";
import { bindCollisionIntangible } from "./bindCollisionIntangible";
import { collisionPairKey } from "./collisionPairKey";
import { createPersistentCollisionWorld } from "./createPersistentCollisionWorld";
import { createVersionedGeometryReadings } from "./createVersionedGeometryReadings";
import { observePersistentLayerCollisions } from "./observePersistentLayerCollisions";
import { syncPersistentCollisionWorld } from "./syncPersistentCollisionWorld";

describe("PersistentCollisionWorld", (): void => {
  for (const reverse of [false, true])
    test.each([8, 16])("keeps both null-containing pairs behind %i pending pairs, reverse=" + reverse, async (count): Promise<void> => {
      const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
      const root: THREE.Scene = new THREE.Scene();
      const cube: THREE.BoxGeometry = new THREE.BoxGeometry();
      const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
      function add(name: string, x: number): THREE.Mesh {
        const mesh: THREE.Mesh = new THREE.Mesh(cube, material);
        mesh.name = name;
        mesh.position.x = x;
        root.add(mesh);
        return mesh;
      }
      try {
        for (let i: number = 0; i < count; ++i) {
          add("p" + i, i * 4);
          add("q" + i, i * 4 + 0.75);
        }
        const first = ["a", "b\0c"] as const;
        const second = ["a\0b", "c"] as const;
        for (const paths of reverse ? [second, first] : [first, second]) {
          const x: number = paths === first ? -10 : -20;
          add(paths[0], x);
          add(paths[1], x + 2);
        }
        root.updateMatrixWorld(true);
        const world = createPersistentCollisionWorld(root, createVersionedGeometryReadings());
        const layer = {
          id: "set", root, localSeconds: 0,
          allowances: [{ first: "c", second: "a\0b", startSeconds: 1, endSeconds: 2, maxPenetration: 0.5 }],
        };
        const props = { time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS };
        let prior: number = 0;
        let fresh: number = 0;
        for (const proxy of world.proxies) {
          const { id, index } = proxy;
          Object.defineProperty(proxy, "id", { get: () => {
            if (index < 2 * count) ++prior;
            else ++fresh;
            return id;
          } });
        }
        const moving = root.getObjectByName(first[1])!;
        moving.position.x = -9.25;
        root.getObjectByName(second[1])!.position.x = -19.25;
        root.updateMatrixWorld(true);
        assert.ok(syncPersistentCollisionWorld(world));
        assert.equal(prior, 0);
        // Two placements, two pair orientations and keys, then one comparison.
        assert.ok(fresh <= 2 + 2 * 4 + 4, String(fresh));
        const held: number = world.pairCache.size;
        let checks: number = 0;
        const partial = observePersistentLayerCollisions(world, {
          ...props, expired: () => ++checks > count,
        }, layer);
        assert.equal(checks, count + 1);
        assert.deepEqual(partial.result.findings[0]!.paths, first);
        const outcomes = partial.settled.settledOutcomes!;
        const full = observePersistentLayerCollisions(world, props, layer);
        assert.deepEqual(full.result, observePlacedSceneCollisions(props));
        moving.position.x = -8;
        root.updateMatrixWorld(true);
        assert.ok(syncPersistentCollisionWorld(world));
        props.time.filmTime = layer.localSeconds = 1;
        const after = observePersistentLayerCollisions(world, props, layer);
        assert.deepEqual({
          held, left: world.pairCache.size,
          resolved: outcomes.get(collisionPairKey(...first))?.kind,
          pending: outcomes.get(collisionPairKey("c", "a\0b"))?.kind,
          contact: after.result.findings[0]?.code,
        }, {
          held: count + 2, left: count + 1, resolved: "witness", pending: "limit", contact: "permitted-contact",
        });
        assert.deepEqual(after.result, observePlacedSceneCollisions(props));
        props.time.filmTime = layer.localSeconds = 2;
        assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, observePlacedSceneCollisions(props));
      } finally {
        cube.dispose();
        material.dispose();
      }
    });

  test.each([8, 16])("reads no resting part or settled clear pair again among %i overlaps", async (count): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const root: THREE.Scene = new THREE.Scene();
    const beam: THREE.BoxGeometry = new THREE.BoxGeometry(2, 0.125, 0.125);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    try {
      for (let i: number = 0; i < count; ++i)
        for (const side of [0, 1]) {
          const mesh: THREE.Mesh = new THREE.Mesh(beam, material);
          mesh.position.set(i * 4, side * 0.5, 0);
          mesh.rotation.z = Math.PI / 4;
          mesh.name = "beam-" + i + "-" + side;
          root.add(mesh);
        }
      root.updateMatrixWorld(true);
      const world = createPersistentCollisionWorld(root, createVersionedGeometryReadings());
      const layer = { id: "set", root, localSeconds: 0 };
      const props = { time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS };
      const read = (): ReturnType<typeof observePersistentLayerCollisions> =>
        observePersistentLayerCollisions(world, props, layer);
      const before = read();
      assert.equal(world.pairCache.size, count);
      assert.deepEqual(before.result.findings, []);
      let keys: number = 0;
      let states: number = 0;
      let parts: number = 0;
      for (const pair of world.pairCache.values()) {
        const { key } = pair;
        let { dirty } = pair;
        Object.defineProperty(pair, "key", { get: () => { ++keys; return key; } });
        Object.defineProperty(pair, "dirty", {
          get: () => { ++states; return dirty; }, set: (value: boolean) => { dirty = value; },
        });
      }
      for (const proxy of world.proxies) {
        let { part } = proxy;
        Object.defineProperty(proxy, "part", {
          get: () => { ++parts; return part; }, set: (value: typeof part) => { part = value; },
        });
      }
      for (const second of [1, 2, 0]) {
        props.time.filmTime = layer.localSeconds = second;
        assert.ok(syncPersistentCollisionWorld(world));
        assert.deepEqual(read().result, before.result);
      }
      const resting = { keys, states, parts };
      const mover = root.children[1]!;
      mover.position.y = 0.05;
      root.updateMatrixWorld(true);
      assert.ok(syncPersistentCollisionWorld(world));
      const moved = read();
      assert.equal(moved.result.findings.length, 1);
      assert.deepEqual(moved.result, observePlacedSceneCollisions(props));
      assert.notEqual(moved.settled.collected.parts[1], before.settled.collected.parts[1]);
      assert.equal(moved.settled.collected.parts[0], before.settled.collected.parts[0]);
      mover.position.y = 5;
      root.updateMatrixWorld(true);
      assert.ok(syncPersistentCollisionWorld(world));
      assert.deepEqual(read().result, before.result);
      assert.equal(moved.settled.settledOutcomes?.size, 1);
      assert.deepEqual(resting, { keys: 0, states: 0, parts: 0 });
    } finally {
      beam.dispose();
      material.dispose();
    }
  });

  test("reports the same first overlap across insertions and moves under a one-pair budget", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const cube: THREE.BoxGeometry = new THREE.BoxGeometry();
    const wide: THREE.BoxGeometry = new THREE.BoxGeometry(6, 1, 1);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const first: string[][] = [];
    try {
      for (const order of [[0, 10, 20, 30, 16, 18], [16, 30, 20, 10, 0, 18], [18, 16, 20, 0, 10, 30]])
        for (const move of [false, true]) {
          const root: THREE.Scene = new THREE.Scene();
          const span: THREE.Mesh = new THREE.Mesh(wide, material);
          span.name = "span";
          for (const x of order) {
            const mesh: THREE.Mesh = x === 18 ? span : new THREE.Mesh(cube, material);
            if (mesh !== span) mesh.name = x === 20 ? "a20" : "b" + x;
            mesh.position.x = move && mesh === span ? -10 : x;
            root.add(mesh);
          }
          root.updateMatrixWorld(true);
          const world = createPersistentCollisionWorld(root, createVersionedGeometryReadings());
          if (move) {
            assert.equal(world.dirtyPairs.size, 0);
            span.position.x = 18;
            root.updateMatrixWorld(true);
            assert.ok(syncPersistentCollisionWorld(world));
          }
          const layer = { id: "set", root, localSeconds: 0 };
          const props = { time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS };
          let stops: number = 0;
          const read = (): ReturnType<typeof observePersistentLayerCollisions> =>
            observePersistentLayerCollisions(world, {
              ...props, expired: (): boolean => ++stops > 0,
            }, layer);
          const sample = read();
          assert.equal(sample.result.findings.length, 1);
          const paths = sample.result.findings[0]!.paths;
          first.push([...paths]);
          const pending: string = collisionPairKey(paths[0] === "a20" ? "b16" : "a20", "span");
          assert.deepEqual(sample.settled.settledOutcomes?.get(pending), { kind: "limit", reason: "time-limit" });
          assert.ok(syncPersistentCollisionWorld(world));
          assert.deepEqual(read().result, observePlacedSceneCollisions(props));
          assert.equal(stops, 1);
          assert.equal(world.dirtyPairs.size, 0);
        }
      assert.deepEqual(first, Array.from({ length: 6 }, () => ["a20", "span"]));
    } finally {
      cube.dispose();
      wide.dispose();
      material.dispose();
    }
  });

  test("keeps older work ahead of moved and new overlaps and cancels separated pairs", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const root: THREE.Scene = new THREE.Scene();
    const cube: THREE.BoxGeometry = new THREE.BoxGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    function add(name: string, x: number): THREE.Mesh {
      const mesh: THREE.Mesh = new THREE.Mesh(cube, material);
      mesh.name = name;
      mesh.position.x = x;
      root.add(mesh);
      return mesh;
    }
    try {
      const m: THREE.Mesh = add("m", 0);
      const n: THREE.Mesh = add("n", 0.8);
      add("y", 10);
      const z: THREE.Mesh = add("z", 10.8);
      add("c", 20);
      const d: THREE.Mesh = add("d", 24);
      add("a", 30);
      const b: THREE.Mesh = add("b", 34);
      root.updateMatrixWorld(true);
      const world = createPersistentCollisionWorld(root, createVersionedGeometryReadings());
      const layer = { id: "set", root, localSeconds: 0 };
      const props = { time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS };
      const waiting = (): string[] => [...world.dirtyPairs].map(({ first, second }) => first.id + second.id);
      function sync(): void {
        root.updateMatrixWorld(true);
        assert.ok(syncPersistentCollisionWorld(world));
      }
      observePersistentLayerCollisions(world, { ...props, expired: () => true }, layer);
      assert.deepEqual(waiting(), ["yz"]);
      m.position.x = 0.1;
      n.position.x = 0.9;
      z.position.x = 10.9;
      d.position.x = 20.8;
      b.position.x = 30.8;
      sync();
      assert.deepEqual(waiting(), ["yz", "ab", "cd", "mn"]);
      b.position.x = 34;
      sync();
      assert.equal(world.pairCache.has(collisionPairKey("a", "b")), false);
      assert.deepEqual(waiting(), ["yz", "cd", "mn"]);
      let checks: number = 0;
      const partial = observePersistentLayerCollisions(world, {
        ...props, expired: () => ++checks === 2,
      }, layer);
      assert.equal(checks, 2);
      assert.deepEqual(partial.result.findings.map(({ paths }) => paths), [["c", "d"], ["y", "z"]]);
      b.position.x = 30.8;
      sync();
      assert.deepEqual(waiting(), ["mn", "ab"]);
      assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, observePlacedSceneCollisions(props));
    } finally {
      cube.dispose();
      material.dispose();
    }
  });

  test("orders cached surface pairs again when contact windows open", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const root: THREE.Scene = new THREE.Scene();
    const solid: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(1);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    try {
      for (const [name, x] of [["y", 10], ["z", 11], ["a", 0], ["b", 1]] as const) {
        const mesh: THREE.Mesh = new THREE.Mesh(solid, material);
        mesh.name = name;
        mesh.position.x = x;
        root.add(mesh);
      }
      root.updateMatrixWorld(true);
      const world = createPersistentCollisionWorld(root, createVersionedGeometryReadings());
      const layer = {
        id: "set", root, localSeconds: 0,
        allowances: [["y", "z"], ["a", "b"]].map(([first, second]) => ({
          first: first!, second: second!, startSeconds: 1, endSeconds: 2, maxPenetration: 0.1,
        })),
      };
      const props = { time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS };
      observePersistentLayerCollisions(world, props, layer);
      assert.equal(world.dirtyPairs.size, 0);
      layer.localSeconds = 1;
      props.time.filmTime = 1;
      const partial = observePersistentLayerCollisions(world, { ...props, expired: () => true }, layer);
      assert.deepEqual([...world.dirtyPairs].map(({ key }) => key), [collisionPairKey("y", "z")]);
      assert.deepEqual(partial.settled.settledOutcomes?.get(collisionPairKey("y", "z")), {
        kind: "limit", reason: "time-limit",
      });
      assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, observePlacedSceneCollisions(props));
    } finally {
      solid.dispose();
      material.dispose();
    }
  });

  test("keeps the world with a crowd and a rope in the scene and reads only what moved", async (): Promise<void> => {
    const geometry: Awaited<ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>> =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const box: THREE.BoxGeometry = new THREE.BoxGeometry();
    const tube: THREE.CylinderGeometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 8);
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const crowd: THREE.InstancedMesh = new THREE.InstancedMesh(box, material, 3);
    const post: THREE.Mesh = new THREE.Mesh(box, material);
    const rope: THREE.Mesh = new THREE.Mesh(tube, material);
    crowd.name = "crowd";
    post.name = "post";
    rope.name = "rope";
    rope.position.set(20, 0, 0);
    const place = (index: number, x: number): void => {
      crowd.setMatrixAt(index, new THREE.Matrix4().makeTranslation(x, 0, 0));
    };
    place(0, 4);
    place(1, 8);
    crowd.setMatrixAt(2, new THREE.Matrix4().makeScale(0, 0, 0));
    const bend = (x: number): void =>
      bindCollisionCapsules(rope, { radius: 0.05, points: [0, -0.5, 0, x, 0, 0, 0, 0.5, 0] });
    bend(0);
    scene.add(crowd, post, rope);
    const production: IAutoMovieRenderFilmProduction = {
      scene, camera, seek: (): void => {}, dispose: (): void => {},
    };
    const cache: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
    // The findings of the kept world, equal to those of a complete collection.
    function read(): string[][] {
      scene.updateMatrixWorld(true);
      const packet: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
        name: "set", production, geometry, collisions: cache,
        sample: { scene, camera, time: { filmTime: 0 }, width: 320, height: 320, mode: "delivery", collisions: "motion" },
      });
      const cold: AutoMovieRenderInspection.IPlacedSceneCollisionResult = observePlacedSceneCollisions({
        time: { filmTime: 0 }, layers: [{ id: "set", root: scene, localSeconds: 0 }],
        geometry, limits: SETTLED_COLLISION_LIMITS,
      });
      const findings: IAutoMovieInspectionDiagnostics.IFinding[] = packet.findings.filter(
        ({ check }: IAutoMovieInspectionDiagnostics.IFinding): boolean => check === "collision");
      assert.deepEqual(findings, cold.findings);
      assert.deepEqual(packet.coverage.filter(({ check }: IAutoMovieInspectionDiagnostics.ICoverage): boolean => check === "collision"), cold.coverage);
      return findings.map(({ paths }: IAutoMovieInspectionDiagnostics.IFinding): string[] => [...paths]);
    }
    try {
      assert.deepEqual(read(), []);
      const world: IPersistentCollisionWorld = cache.worlds.get("set")!;
      assert.deepEqual(world.proxies.map(({ id }: IPersistentCollisionWorld["proxies"][number]): string => id), [
        "crowd/instance/0", "crowd/instance/1", "post", "rope/segment/0", "rope/segment/1",
      ]);
      const parts = (): unknown[] => world.proxies.map(({ part }: IPersistentCollisionWorld["proxies"][number]): unknown => part);

      // One member walks into the post: its part alone is read again.
      const resting: unknown[] = parts();
      place(0, 0.8);
      assert.deepEqual(read(), [["crowd/instance/0", "post"]]);
      assert.equal(cache.worlds.get("set"), world);
      assert.deepEqual(parts().map((part: unknown, i: number): boolean => part === resting[i]), [false, true, true, true, true]);

      // The rope swings against the other side of the post, bent in its record alone.
      rope.position.x = -0.5;
      bend(0.01);
      assert.ok(read().some((paths: string[]): boolean => paths.includes("post") && paths.some((path: string): boolean => path.startsWith("rope/"))));
      assert.equal(cache.worlds.get("set"), world);

      // A member that appears is a new part, and so is one that goes away.
      place(2, -8);
      read();
      const grown: IPersistentCollisionWorld = cache.worlds.get("set")!;
      assert.notEqual(grown, world);
      assert.equal(grown.proxies.length, 6);
      crowd.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0));
      read();
      assert.equal(cache.worlds.get("set")!.proxies.length, 5);

      // At rest again, nothing is read.
      const still: IPersistentCollisionWorld = cache.worlds.get("set")!;
      read();
      assert.equal(cache.worlds.get("set"), still);
      assert.deepEqual(still.batches.map(({ fresh }: IPersistentCollisionWorld["batches"][number]): number => fresh.size), [0, 0]);
    } finally {
      crowd.dispose();
      box.dispose();
      tube.dispose();
      material.dispose();
    }
  });

  test("reuses a fixed contact across authored layers and regrades film-clock windows on seeks", async (): Promise<void> => {
    const native: Awaited<ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>> =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    let contacts: number = 0;
    const geometry: Pick<typeof native, "contact"> = {
      contact: (...args: Parameters<typeof native.contact>): ReturnType<typeof native.contact> => {
        ++contacts;
        return native.contact(...args);
      },
    };
    const scene: THREE.Scene = new THREE.Scene();
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera();
    const box: THREE.BoxGeometry = new THREE.BoxGeometry();
    const plane: THREE.PlaneGeometry = new THREE.PlaneGeometry();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const first: THREE.Mesh = new THREE.Mesh(box, material);
    const second: THREE.Mesh = new THREE.Mesh(box, material);
    const card: THREE.Mesh = new THREE.Mesh(plane, material);
    first.name = "first";
    second.name = "second";
    second.position.y = 0.99;
    card.name = "card";
    scene.add(first, second, card);
    scene.updateMatrixWorld(true);
    const opaque: Map<THREE.Object3D, readonly never[]> = new Map([[card, []]]);
    function layerAt(t: number): AutoMovieRenderInspection.IPlacedSceneCollisionLayer {
      return {
        id: "set", root: scene, localSeconds: t + 5, required: true, opaque,
        filmContactAllowances: [{
          first: "second", second: "first", startSeconds: 1, endSeconds: 2, maxPenetration: 0.02,
        }],
      };
    }
    const production: IAutoMovieRenderFilmProduction = {
      scene, camera,
      seek: (): void => {},
      dispose: (): void => {},
      inspectionLayers: ({ time }: { time: IAutoMovieInspectionDiagnostics.ITime }):
        AutoMovieRenderInspection.IPlacedSceneCollisionProps["layers"] => [layerAt(time.filmTime)],
    };
    const collisions: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
    function read(filmTime: number): void {
      const time: IAutoMovieInspectionDiagnostics.ITime = { filmTime };
      const packet: IAutoMovieInspectionDiagnostics = inspectFilmProduction({
        name: "set", production, geometry, collisions,
        sample: { scene, camera, time, width: 320, height: 320, mode: "delivery", collisions: "motion" },
      });
      const cold: AutoMovieRenderInspection.IPlacedSceneCollisionResult = observePlacedSceneCollisions({
        time, layers: [layerAt(filmTime)], geometry: native, limits: SETTLED_COLLISION_LIMITS,
      });
      assert.deepEqual(packet.findings.filter(({ check }: IAutoMovieInspectionDiagnostics.IFinding): boolean => check === "collision"), cold.findings);
      assert.deepEqual(packet.coverage.filter(({ check }: IAutoMovieInspectionDiagnostics.ICoverage): boolean => check === "collision"), cold.coverage);
    }
    try {
      for (const t of [0, 0.5, 1, 1.5, 2, 1]) read(t);
      assert.equal(contacts, 1);
      opaque.clear();
      read(3);
      opaque.set(card, []);
      read(4);
    } finally {
      box.dispose();
      plane.dispose();
      material.dispose();
    }
  });

  test("tests no pair of two parts at rest again, detects late moves and matches cold collision output", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const floorGeo: THREE.BoxGeometry = new THREE.BoxGeometry(10, 0.2, 10);
    const propGeo: THREE.CylinderGeometry = new THREE.CylinderGeometry(
      0.2,
      0.2,
      0.6,
      12,
    );
    const moverGeo: THREE.IcosahedronGeometry = new THREE.IcosahedronGeometry(
      0.25,
      1,
    );
    const floor: THREE.Mesh = new THREE.Mesh(floorGeo, material);
    floor.name = "floor";
    floor.position.set(0, -0.1, 0);
    const staticProp: THREE.Mesh = new THREE.Mesh(propGeo, material);
    staticProp.name = "prop";
    // Its corner stands on the floor, so the two at rest are a pair.
    staticProp.position.set(2, 0.3, 0);
    const mover: THREE.Mesh = new THREE.Mesh(moverGeo, material);
    mover.name = "mover";
    mover.position.set(-2, 0.5, 0);
    scene.add(floor, staticProp, mover);
    scene.updateMatrixWorld(true);

    try {
      const readings = createVersionedGeometryReadings();
      const world = createPersistentCollisionWorld(scene, readings);
      assert.equal(world.proxies.length, 3);
      const waiting = (): string[] => [...world.dirtyPairs].map(({ key }): string => key);
      const resting: string = collisionPairKey("floor", "prop");
      assert.ok(waiting().includes(resting));

      for (let frame: number = 0; frame < 4; ++frame) {
        const seconds: number = frame / 30;
        mover.position.set(-2 + frame * 0.2, 0.5, 0);
        scene.updateMatrixWorld(true);
        if (frame > 0) {
          assert.equal(syncPersistentCollisionWorld(world), true);
          assert.deepEqual(world.dirtyProxies, [world.proxies.findIndex(({ id }) => id === "mover")]);
          assert.ok(world.pairCache.has(resting) && !waiting().includes(resting));
        }
        const layer = {
          id: "main",
          root: scene,
          localSeconds: seconds,
          sweeps: [] as const,
        };
        const props = {
          time: { filmTime: seconds, outputFrame: frame },
          layers: [layer],
          geometry,
          refinement: "region" as const,
          limits: SETTLED_COLLISION_LIMITS,
        };
        const persistent = observePersistentLayerCollisions(world, props, layer);
        const cold = observePlacedSceneCollisions(props);
        assert.deepEqual(persistent.result, cold);
      }

      // A part that moves after a rest is found at once.
      staticProp.position.set(2, -0.05, 0);
      scene.updateMatrixWorld(true);
      assert.equal(syncPersistentCollisionWorld(world), true);
      assert.ok(waiting().includes(resting));

      const layer = {
        id: "main",
        root: scene,
        localSeconds: 4 / 30,
        sweeps: [] as const,
      };
      const props = {
        time: { filmTime: 4 / 30, outputFrame: 4 },
        layers: [layer],
        geometry,
        refinement: "region" as const,
        limits: SETTLED_COLLISION_LIMITS,
      };
      const afterMove = observePersistentLayerCollisions(world, props, layer);
      const coldAfterMove = observePlacedSceneCollisions(props);
      assert.deepEqual(afterMove.result, coldAfterMove);
      assert.ok(
        afterMove.result.findings.some(
          (f) => f.paths.includes("floor") && f.paths.includes("prop"),
        ),
      );
    } finally {
      floorGeo.dispose();
      propGeo.dispose();
      moverGeo.dispose();
      material.dispose();
    }
  });

  test("goes on in the next frames with the pairs an expired time left over", async (): Promise<void> => {
    const geometry: Awaited<ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>> =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const cube: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
    // Four boxes in a row, each 0.1 m inside the next: three overlaps.
    for (const [index, name] of ["a", "b", "c", "d"].entries()) {
      const mesh: THREE.Mesh = new THREE.Mesh(cube, material);
      mesh.name = name;
      mesh.position.x = index * 0.9;
      scene.add(mesh);
    }
    scene.updateMatrixWorld(true);
    const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = {
      id: "main", root: scene, localSeconds: 0,
    };
    const props: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
      time: { filmTime: 0 }, layers: [layer], geometry, limits: SETTLED_COLLISION_LIMITS,
    };
    try {
      const world: IPersistentCollisionWorld =
        createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      const found: number[] = [];
      const pending: number[] = [];
      let last: AutoMovieRenderInspection.IPlacedSceneCollisionResult | undefined;
      // The time is over from the start of every frame.
      for (let frame: number = 0; frame < 3; ++frame) {
        if (frame > 0) assert.equal(syncPersistentCollisionWorld(world), true);
        last = observePersistentLayerCollisions(
          world, { ...props, expired: (): boolean => true }, layer,
        ).result;
        found.push(last.findings.length);
        pending.push(last.coverage.filter((row: IAutoMovieInspectionDiagnostics.ICoverage): boolean =>
          !row.success && row.code === "time-limit").length);
      }
      assert.deepEqual(found, [1, 2, 3]);
      assert.deepEqual(pending, [1, 1, 0]);
      assert.deepEqual(last, observePlacedSceneCollisions(props));
    } finally {
      cube.dispose();
      material.dispose();
    }
  });

  test("finds a gap of hundredths of a millimetre that closes over a few frames",async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const cube: THREE.BoxGeometry = new THREE.BoxGeometry(1e-4, 1e-4, 1e-4);
    const still: THREE.Mesh = new THREE.Mesh(cube, material);
    still.name = "still";
    const mover: THREE.Mesh = new THREE.Mesh(cube, material);
    mover.name = "mover";
    scene.add(still, mover);
    try {
      let world: IPersistentCollisionWorld | undefined;
      const found: number[] = [];
      for (const [frame, gap] of [2e-5, 1e-5, -2e-5].entries()) {
        mover.position.set(1e-4 + gap, 3e-5, 3e-5);
        scene.updateMatrixWorld(true);
        if (world === undefined)
          world = createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
        else assert.equal(syncPersistentCollisionWorld(world), true);
        const layer = { id: "main", root: scene, localSeconds: frame, sweeps: [] as const };
        const props = {
          time: { filmTime: frame, outputFrame: frame },
          layers: [layer],
          geometry,
          refinement: "region" as const,
          limits: SETTLED_COLLISION_LIMITS,
        };
        const persistent = observePersistentLayerCollisions(world, props, layer);
        assert.deepEqual(persistent.result, observePlacedSceneCollisions(props));
        found.push(persistent.result.findings.length);
      }
      assert.deepEqual(found, [0, 0, 1]);
    } finally {
      cube.dispose();
      material.dispose();
    }
  });

  test("keeps a rigidly moving assembly incremental without rebuild, and invalidates when hinged internally", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const assembly: THREE.Group = new THREE.Group();
    assembly.name = "ball-assembly";
    const partA: THREE.Mesh = new THREE.Mesh(boxGeo, material);
    partA.name = "shell";
    const partB: THREE.Mesh = new THREE.Mesh(boxGeo, material);
    partB.name = "seam";
    partB.position.set(0.1, 0, 0);
    assembly.add(partA, partB);
    scene.add(assembly);
    scene.updateMatrixWorld(true);
    bindCollisionAssembly(assembly, [partA, partB]);

    try {
      const readings = createVersionedGeometryReadings();
      const world = createPersistentCollisionWorld(scene, readings);
      // Translate and rotate the whole rigid assembly: must stay incremental.
      assembly.position.set(1.5, 0.8, -0.4);
      assembly.rotation.set(0.4, 1.1, -0.3);
      scene.updateMatrixWorld(true);
      assert.equal(syncPersistentCollisionWorld(world), true);
      const layer = {
        id: "main",
        root: scene,
        localSeconds: 1 / 30,
        sweeps: [] as const,
      };
      const props = {
        time: { filmTime: 1 / 30, outputFrame: 1 },
        layers: [layer],
        geometry,
        refinement: "region" as const,
        limits: SETTLED_COLLISION_LIMITS,
      };
      assert.deepEqual(
        observePersistentLayerCollisions(world, props, layer).result,
        observePlacedSceneCollisions(props),
      );

      // A member that leaves its group changes the pairs: a new world.
      partB.position.set(0.25, 0.1, 0);
      scene.updateMatrixWorld(true);
      assert.equal(syncPersistentCollisionWorld(world), false);
    } finally {
      boxGeo.dispose();
      material.dispose();
    }
  });

  test("keeps the world and its still pairs while a door turns, and builds it when the door leaves and meets its frame", async (): Promise<void> => {
    const native = await AutoMoviePhysicsPhysicalGeometry.prepare();
    let contacts: number = 0;
    const geometry: Pick<typeof native, "contact"> = {
      contact: (...args: Parameters<typeof native.contact>): ReturnType<typeof native.contact> => {
        ++contacts;
        return native.contact(...args);
      },
    };
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const post: THREE.BoxGeometry = new THREE.BoxGeometry(0.1, 2, 0.1);
    const leaf: THREE.BoxGeometry = new THREE.BoxGeometry(0.8, 2, 0.04);
    const cube: THREE.BoxGeometry = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    function add(parent: THREE.Object3D, name: string, geometry: THREE.BufferGeometry, x: number, z: number): THREE.Mesh {
      const mesh: THREE.Mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, 0, z);
      parent.add(mesh);
      return mesh;
    }
    const door: THREE.Group = new THREE.Group();
    const hinge: THREE.Group = new THREE.Group();
    door.name = "door";
    hinge.name = "hinge";
    door.add(hinge);
    const frame: THREE.Mesh = add(door, "frame", post, -0.05, 0);
    const wing: THREE.Mesh = add(hinge, "wing", leaf, 0.4, 0);
    scene.add(door);
    // Two pieces of furniture inside each other, and one in the way of the door.
    add(scene, "chest", cube, 3, 0);
    add(scene, "crate", cube, 3.4, 0);
    add(scene, "stool", cube, 0.3, 1);
    scene.updateMatrixWorld(true);
    bindCollisionAssembly(door, [frame, wing]);
    const kept: IFilmProductionCollisionCache = createFilmProductionCollisionCache();
    const worlds: Set<IPersistentCollisionWorld> = new Set();
    const found: boolean[] = [];
    try {
      for (let at: number = 0; at < 12; ++at) {
        // Shut at both ends, turning between them.
        hinge.rotation.y = at === 0 || at === 11 ? 0 : -at * 0.15;
        scene.updateMatrixWorld(true);
        const props: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
          time: { filmTime: at }, layers: [{ id: "main", root: scene, localSeconds: at }],
          geometry, limits: SETTLED_COLLISION_LIMITS,
        };
        contacts = 0;
        const result = observePlacedSceneCollisions(props, undefined, undefined, kept);
        const asked: number = contacts;
        assert.deepEqual(result, observePlacedSceneCollisions(props), `frame ${at}`);
        worlds.add(kept.worlds.get("main")!);
        found.push(result.findings.some(({ paths }): boolean => paths.includes("stool")));
        // Only what the door is near is asked again, never the furniture.
        if (at > 1 && at < 11) assert.ok(asked <= 1, `frame ${at} asked ${asked} pairs`);
      }
      assert.equal(worlds.size, 3);
      assert.ok(found.includes(true) && !found[1] && !found.at(-1));
    } finally {
      post.dispose();
      leaf.dispose();
      cube.dispose();
      material.dispose();
    }
  });

  test("keeps the world of a moving model whose record has lost its bound parts", (): void => {
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const boxGeo: THREE.BoxGeometry = new THREE.BoxGeometry();
    const parts: THREE.Mesh[] = [0, 3].map((x: number): THREE.Mesh => {
      const mesh: THREE.Mesh = new THREE.Mesh(boxGeo, material);
      mesh.position.x = x;
      return mesh;
    });
    const model: THREE.Group = new THREE.Group();
    model.add(...parts);
    scene.add(model);
    scene.updateMatrixWorld(true);
    bindCollisionAssembly(model, parts);
    // A record that was read back from a file has no bound objects.
    model.userData = JSON.parse(JSON.stringify(model.userData));
    try {
      const world: IPersistentCollisionWorld = createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      assert.equal(world.assemblies.length, 1);
      for (const x of [1, 2]) {
        model.position.x = x;
        scene.updateMatrixWorld(true);
        assert.equal(syncPersistentCollisionWorld(world), true);
      }
    } finally {
      boxGeo.dispose();
      material.dispose();
    }
  });

  test("re-reads a material edited in place as the cold path does", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const floorMaterial: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const propMaterial: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const floorGeo: THREE.BoxGeometry = new THREE.BoxGeometry(10, 0.2, 10);
    const propGeo: THREE.BoxGeometry = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const floor: THREE.Mesh = new THREE.Mesh(floorGeo, floorMaterial);
    floor.name = "floor";
    floor.position.set(0, -0.1, 0);
    // Sunk 0.05 m into the floor, so the stock pair reports a penetration.
    const prop: THREE.Mesh = new THREE.Mesh(propGeo, propMaterial);
    prop.name = "prop";
    prop.position.set(0, 0.15, 0);
    scene.add(floor, prop);
    scene.updateMatrixWorld(true);

    try {
      const world = createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      const layer = { id: "main", root: scene, localSeconds: 0, sweeps: [] as const };
      const props = {
        time: { filmTime: 0, outputFrame: 0 },
        layers: [layer],
        geometry,
        refinement: "region" as const,
        limits: SETTLED_COLLISION_LIMITS,
      };
      const stock = observePersistentLayerCollisions(world, props, layer).result;
      assert.deepEqual(stock, observePlacedSceneCollisions(props));
      assert.ok(stock.findings.some((f) => f.paths.includes("prop")));

      const edits: readonly (readonly [Partial<THREE.MeshBasicMaterial>, Partial<THREE.MeshBasicMaterial>])[] = [
        [{ transparent: true, opacity: 0 }, { transparent: false, opacity: 1 }],
        [{ visible: false }, { visible: true }],
        [{ alphaTest: 0.5, opacity: 0.25 }, { alphaTest: 0, opacity: 1 }],
        [{ side: THREE.BackSide }, { side: THREE.FrontSide }],
      ];
      for (const [edit, restore] of edits) {
        Object.assign(propMaterial, edit);
        assert.equal(syncPersistentCollisionWorld(world), true);
        const observed = observePersistentLayerCollisions(world, props, layer).result;
        assert.deepEqual(observed, observePlacedSceneCollisions(props), JSON.stringify(edit));
        assert.equal(observed.findings.some((f) => f.paths.includes("prop")), false);

        Object.assign(propMaterial, restore);
        assert.equal(syncPersistentCollisionWorld(world), true);
        assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, stock);
      }
      // A surface that is seen through or tested for coverage it has is still one.
      for (const edit of [{ transparent: true, opacity: 0.5 }, { transparent: false, opacity: 1, alphaTest: 0.5 }]) {
        Object.assign(propMaterial, edit);
        assert.equal(syncPersistentCollisionWorld(world), true);
        assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, stock);
      }
    } finally {
      floorGeo.dispose();
      propGeo.dispose();
      floorMaterial.dispose();
      propMaterial.dispose();
    }
  });

  test("reads no part of a subtree that is no solid and keeps the world through its changes", async (): Promise<void> => {
    const geometry = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const floorGeo: THREE.BoxGeometry = new THREE.BoxGeometry(10, 0.2, 10);
    const poolGeo: THREE.BoxGeometry = new THREE.BoxGeometry(2, 0.5, 2);
    const cardGeo: THREE.PlaneGeometry = new THREE.PlaneGeometry(1, 1);
    const floor: THREE.Mesh = new THREE.Mesh(floorGeo, material);
    floor.name = "floor";
    // Water sunk into the floor and fog cards drawn as an instanced batch.
    const effects: THREE.Group = new THREE.Group();
    effects.name = "effects";
    const pool: THREE.Mesh = new THREE.Mesh(poolGeo, material);
    pool.name = "pool";
    const cards: THREE.InstancedMesh = new THREE.InstancedMesh(cardGeo, material, 2);
    cards.name = "cards";
    effects.add(pool, cards);
    bindCollisionIntangible(effects);
    scene.add(floor, effects);
    scene.updateMatrixWorld(true);

    try {
      const world = createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      assert.deepEqual(world.proxies.map((proxy) => proxy.id), ["floor"]);
      const layer = { id: "main", root: scene, localSeconds: 0, sweeps: [] as const };
      const props = {
        time: { filmTime: 0, outputFrame: 0 },
        layers: [layer],
        geometry,
        refinement: "region" as const,
        limits: SETTLED_COLLISION_LIMITS,
      };
      // The floor alone is checked: no part row names the pool or the cards.
      const cold = observePlacedSceneCollisions(props);
      assert.deepEqual(cold, {
        findings: [],
        coverage: [
          {
            check: "collision",
            key: JSON.stringify(["main", "layer"]),
            required: false,
            success: true,
          },
        ],
      });
      assert.deepEqual(observePersistentLayerCollisions(world, props, layer).result, cold);

      // Effects showing and hiding inside the subtree need no rebuild.
      cards.visible = false;
      pool.position.y = 0.4;
      scene.updateMatrixWorld(true);
      assert.equal(syncPersistentCollisionWorld(world), true);
    } finally {
      floorGeo.dispose();
      poolGeo.dispose();
      cardGeo.dispose();
      cards.dispose();
      material.dispose();
    }
  });

  /**
   * Verify the authored shell through both collision readers and the depth mask.
   */
  test("reads an authored translucent shell as a solid without making it an opaque blocker", async (): Promise<void> => {
    const geometry: Awaited<ReturnType<typeof AutoMoviePhysicsPhysicalGeometry.prepare>> =
      await AutoMoviePhysicsPhysicalGeometry.prepare();
    const scene: THREE.Scene = new THREE.Scene();
    const glass: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build({
      id: "shell",
      name: null,
      baseColor: { r: 0.4, g: 0.7, b: 0.9, a: null, hex: null },
      metallic: 0,
      roughness: 0.1,
      emissive: null,
      opacity: 0.32,
      baseColorTexture: null,
    });
    const cloned: THREE.MeshPhysicalMaterial = glass.clone();
    const display: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const shell: THREE.CylinderGeometry = new THREE.CylinderGeometry(
      0.4,
      0.4,
      0.06,
      8,
    );
    const box: THREE.BoxGeometry = new THREE.BoxGeometry(0.1, 0.1, 0.1);
    const wing: THREE.Mesh = new THREE.Mesh(shell, cloned);
    const prop: THREE.Mesh = new THREE.Mesh(box, display);
    wing.name = "wing";
    prop.name = "prop";
    prop.position.y = 0.04;
    scene.add(wing, prop);
    scene.updateMatrixWorld(true);
    const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = {
      id: "main",
      root: scene,
      localSeconds: 0,
      required: true,
      sweeps: [],
    };
    const props: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
      time: { filmTime: 0 },
      layers: [layer],
      geometry,
      refinement: "region",
      limits: SETTLED_COLLISION_LIMITS,
    };
    try {
      assert.equal(stockOpaqueDepthMaterial(cloned), false);
      const world: ReturnType<typeof createPersistentCollisionWorld> =
        createPersistentCollisionWorld(scene, createVersionedGeometryReadings());
      const report: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
        observePersistentLayerCollisions(world, props, layer).result;
      assert.deepEqual(report, observePlacedSceneCollisions(props));
      assert.ok(report.findings.some(({ code, paths }) =>
        code === "scene-penetration" && paths.includes("wing") && paths.includes("prop"),
      ));
      assert.ok(!report.coverage.some((row) => !row.success && row.paths?.includes("wing")));
      cloned.opacity = 0;
      assert.equal(syncPersistentCollisionWorld(world), true);
      const withdrawn: AutoMovieRenderInspection.IPlacedSceneCollisionResult =
        observePersistentLayerCollisions(world, props, layer).result;
      assert.deepEqual(withdrawn, observePlacedSceneCollisions(props));
      assert.equal(withdrawn.findings.length, 0);
    } finally {
      shell.dispose();
      box.dispose();
      glass.dispose();
      cloned.dispose();
      display.dispose();
    }
  });
});
