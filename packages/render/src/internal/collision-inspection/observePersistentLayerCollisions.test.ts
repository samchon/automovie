import type { IAutoMoviePreparePhysicalGeometry } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalGeometry } from "@automovie/physics";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { observePlacedSceneCollisions } from "../inspection-identity/observePlacedSceneCollisions";
import { SETTLED_COLLISION_LIMITS } from "../production-admission/SETTLED_COLLISION_LIMITS";
import type { IPersistentCollisionWorld } from "./IPersistentCollisionWorld";
import { bindCollisionJointedBody } from "./bindCollisionJointedBody";
import { collisionPairKey } from "./collisionPairKey";
import { createPersistentCollisionWorld } from "./createPersistentCollisionWorld";
import { createVersionedGeometryReadings } from "./createVersionedGeometryReadings";
import { observePersistentLayerCollisions } from "./observePersistentLayerCollisions";
import { syncPersistentCollisionWorld } from "./syncPersistentCollisionWorld";

type Contact = IAutoMoviePreparePhysicalGeometry.IQueries["contact"];

/** Two unit cubes on one line, the first at `x` and the second at 0.875 metres. */
function placeCubes(x: number): { readonly root: THREE.Group; readonly a: THREE.Mesh; readonly b: THREE.Mesh } {
  const root: THREE.Group = new THREE.Group();
  const [a, b] = (["a", "b"] as const).map((name): THREE.Mesh => {
    const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    mesh.name = name;
    return mesh;
  }) as [THREE.Mesh, THREE.Mesh];
  a.position.x = x;
  b.position.x = 0.875;
  root.add(a, b);
  root.updateMatrixWorld(true);
  return { root, a, b };
}

const build = (root: THREE.Object3D): IPersistentCollisionWorld =>
  createPersistentCollisionWorld(root, createVersionedGeometryReadings());

/** What the kept world finds, after checking it against a complete collection of the same scene. */
function observe(
  world: IPersistentCollisionWorld,
  contact: Contact,
  layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer,
): string[] {
  const props: AutoMovieRenderInspection.IPlacedSceneCollisionProps = {
    time: { filmTime: layer.localSeconds }, layers: [layer], geometry: { contact }, limits: SETTLED_COLLISION_LIMITS,
  };
  const { result } = observePersistentLayerCollisions(world, props, layer);
  assert.deepEqual(result, observePlacedSceneCollisions(props));
  return result.findings.map(({ code }): string => code);
}

describe("observePersistentLayerCollisions", (): void => {
  // The cubes overlap by 0.125 metres and the shift. A shift of 2^-57 is lost when that is rounded to nearest.
  const DEPTHS = [[0, true], [2 ** -57, false]] as const;

  test("a depth just beyond its allowance is a penetration, at first and when the window opens", async (): Promise<void> => {
    const { contact } = await AutoMoviePhysicsPhysicalGeometry.prepare();
    for (const [shift, fits] of DEPTHS) {
      const { root } = placeCubes(shift);
      const allowances = [{ first: "a", second: "b", startSeconds: 1, endSeconds: 2, maxPenetration: 0.125 }];
      const kept: IPersistentCollisionWorld = build(root);
      assert.deepEqual(observe(kept, contact, { id: "set", root, localSeconds: 0, allowances }), ["scene-penetration"]);
      for (const world of [kept, build(root)])
        assert.deepEqual(observe(world, contact, { id: "set", root, localSeconds: 1, allowances }),
          [fits ? "permitted-contact" : "scene-penetration"]);
    }
  });

  test("a depth just beyond the give of a jointed body is a penetration", async (): Promise<void> => {
    const { contact } = await AutoMoviePhysicsPhysicalGeometry.prepare();
    for (const [shift, fits] of DEPTHS) {
      const { root, a, b } = placeCubes(shift);
      bindCollisionJointedBody(root, { parts: [a, b], exclusions: [], give: 0.125 });
      assert.deepEqual(observe(build(root), contact, { id: "set", root, localSeconds: 0 }),
        fits ? [] : ["scene-penetration"]);
    }
  });

  test("a receipt without the bound of its depth leaves the pair unavailable until one has it", async (): Promise<void> => {
    const native = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const { root, b } = placeCubes(0);
    const world: IPersistentCollisionWorld = build(root);
    const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = { id: "set", root, localSeconds: 0, sweeps: [] };
    const unbounded: Contact = (...args) => {
      const receipt = native.contact(...args);
      if (receipt === null) return null;
      const { separationLower: _bound, ...rest } = receipt;
      return rest;
    };
    const { result, settled } = observePersistentLayerCollisions(world, {
      time: { filmTime: 0 }, layers: [layer], geometry: { contact: unbounded }, limits: SETTLED_COLLISION_LIMITS,
    }, layer);
    assert.deepEqual(result.findings, []);
    assert.deepEqual(result.coverage.filter(({ success }) => !success), [{
      check: "collision", key: JSON.stringify(["set", "frame", "a", "b"]), required: false, success: false,
      type: "deferred", code: "native-query-unavailable", reason: "native-query-unavailable",
      paths: ["a", "b"], basis: "static",
    }]);
    assert.deepEqual(settled.settledOutcomes?.get(collisionPairKey("a", "b")),
      { kind: "limit", reason: "motion-pair-unavailable" });
    b.position.x = 0.75;
    root.updateMatrixWorld(true);
    assert.ok(syncPersistentCollisionWorld(world));
    assert.deepEqual(observe(world, native.contact, layer), ["scene-penetration"]);
  });

  test("a pair keeps one reader while its parts move and gets another when a shape changes", async (): Promise<void> => {
    const native = await AutoMoviePhysicsPhysicalGeometry.prepare();
    const { root, b } = placeCubes(0);
    const world: IPersistentCollisionWorld = build(root);
    const asked: { readonly prepared: IAutoMoviePreparePhysicalGeometry.IPrepared; readonly reader: unknown }[] = [];
    const contact: Contact = (...args) => {
      const prepared = args[4]!;
      asked.push({ prepared, reader: prepared.read!() });
      return native.contact(...args);
    };
    const layer: AutoMovieRenderInspection.IPlacedSceneCollisionLayer = { id: "set", root, localSeconds: 0 };
    // Two moves, then a wider cube and the first one again.
    for (const [x, wide] of [[0.875, 1], [0.75, 1], [0.625, 1], [0.625, 1.5], [0.625, 1]] as const) {
      b.position.x = x;
      b.scale.x = wide;
      root.updateMatrixWorld(true);
      assert.ok(syncPersistentCollisionWorld(world));
      assert.deepEqual(observe(world, contact, layer), ["scene-penetration"]);
      assert.deepEqual(observe(build(root), native.contact, layer), ["scene-penetration"]);
      // The moved cube brings the box of its new place.
      const { min, max } = asked.at(-1)!.prepared.b;
      assert.ok(min.x <= x - wide / 2 && min.x > x - wide / 2 - 1e-6, String(min.x));
      assert.ok(max.x >= x + wide / 2 && max.x < x + wide / 2 + 1e-6, String(max.x));
    }
    assert.deepEqual(asked.slice(1).map(({ reader }, i) => reader === asked[i]!.reader), [true, true, false, false]);
    // The cube at rest keeps the box that was prepared for its place.
    assert.equal(new Set(asked.map(({ prepared }) => prepared.a)).size, 1);
  });
});
