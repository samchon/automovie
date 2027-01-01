import type {
  IAutoMovieModel,
  IAutoMovieProductionReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { createModel } from "../test/engine/createModel";
import { createTestProduction } from "../test/engine/createTestProduction";
import { prepareFilmEnvironmentDrawGroups } from "./prepareFilmEnvironmentDrawGroups";

const FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function watchDisposal(root: THREE.Object3D) {
  const materials: THREE.Material[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const list = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of list)
      if (!materials.includes(material)) materials.push(material);
    if (!geometries.includes(object.geometry)) geometries.push(object.geometry);
  });
  const counts = new Map<object, number>();
  for (const resource of [...materials, ...geometries]) {
    const original = resource.dispose.bind(resource);
    resource.dispose = (): void => {
      counts.set(resource, (counts.get(resource) ?? 0) + 1);
      original();
    };
  }
  return {
    materials,
    geometries,
    counts,
    total(): number {
      return [...counts.values()].reduce((sum, value) => sum + value, 0);
    },
  };
}

test("retires one abandoned environment group per membership change and disposes idempotently", () => {
  const model: IAutoMovieModel = { ...createModel(), id: "shared-draw" };
  const base = createTestProduction([{ shot: "a", duration: 2 }, { shot: "b", duration: 2 }]);
  const production: IAutoMovieProductionReader = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
    layer(entryId: string, seconds: number) {
      const placements = entryId === "play-1"
        ? ["b-1"]
        : seconds < 1
          ? ["a-1"]
          : ["a-1", "a-2"];
      return {
        success: true as const,
        value: {
          type: "play" as const,
          entryId,
          view: {
            shotId: entryId,
            shotSecond: seconds,
            environment: {
              id: "env-disposal",
              key: `${entryId}:${placements.join(",")}`,
              spaces: [],
              placements: placements.map((id) => ({
                id, entryId: id, path: [id], iterations: [], frame: FRAME,
                model: null, bounds: null, anchored: false, anchoredParts: [],
              })),
            },
            draws: placements.map((placement) => ({ placement, model })),
            instances: [],
            surfaceGraphics: [],
            practicalSurfaces: [],
            flames: [],
            fonts: [],
          },
        },
      };
    },
  });
  const scene = new THREE.Scene();
  const groups = prepareFilmEnvironmentDrawGroups(production, scene);
  const root = (entryId: string) => scene.getObjectByName(`environment:draw-groups:${entryId}`);
  let watched: ReturnType<typeof watchDisposal> | undefined;
  try {
    groups.place(0.5);
    const first = root("play-0");
    assert.ok(first !== undefined);
    watched = watchDisposal(first);
    assert.ok(watched.total() === 0);
    assert.equal(first.getObjectByName("a-1") !== undefined, true);
    assert.equal(first.getObjectByName("a-2") === undefined, true);

    groups.place(1.5);
    assert.equal(first.parent, null, "the abandoned group root is removed");
    assert.equal(watched!.total(), 0, "a shared template stays alive while its replacement root uses it");
    const second = root("play-0");
    assert.ok(second !== undefined && second !== first);
    assert.ok(second.getObjectByName("a-1") !== undefined);
    assert.ok(second.getObjectByName("a-2") !== undefined);
    assert.equal(scene.children.filter((child) => child.name.startsWith("environment:draw-groups:")).length, 1);

    groups.place(2.5);
    assert.ok(second.parent !== null, "the previous entry is retained for reuse");
    assert.equal(second.visible, false);
    const other = root("play-1");
    assert.ok(other !== undefined);
    assert.equal(other.visible, true);
    assert.equal(scene.children.filter((child) => child.name.startsWith("environment:draw-groups:")).length, 2);

    groups.place(0.5);
    assert.equal(other.visible, false);
    const returned = root("play-0");
    assert.ok(returned !== undefined && returned.visible === true);
    assert.equal(second.parent, null, "the changed membership retires its previous root");
  } finally {
    groups.dispose();
  }
  assert.equal(scene.children.filter((child) => child.name.startsWith("environment:draw-groups:")).length, 0);
  const disposedAfterClose = watched!.total();
  assert.ok(disposedAfterClose > 0, "final disposal releases the shared template resources");
  const beforeRepeat = scene.children.length;
  groups.dispose();
  assert.equal(scene.children.length, beforeRepeat, "repeated disposal releases nothing again");
  assert.equal(watched!.total(), disposedAfterClose, "repeated disposal releases no resource again");
});

test("evicts the oldest retained entry and disposes only its own resources once", () => {
  const models: IAutoMovieModel[] = Array.from({ length: 7 }, (_, i) => ({
    ...createModel(), id: `entry-model-${i}`,
  }));
  const base = createTestProduction(
    Array.from({ length: 7 }, (_, i) => ({ shot: `s${i}`, duration: 1 })),
  );
  const production: IAutoMovieProductionReader = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
    layer(entryId: string, seconds: number) {
      const index = Number(entryId.slice("play-".length));
      const placement = `draw-${index}`;
      return {
        success: true as const,
        value: {
          type: "play" as const,
          entryId,
          view: {
            shotId: entryId,
            shotSecond: seconds,
            environment: {
              id: "env-evict",
              key: entryId,
              spaces: [],
              placements: [{
                id: placement, entryId: placement, path: [placement], iterations: [],
                frame: FRAME, model: null, bounds: null, anchored: false, anchoredParts: [],
              }],
            },
            draws: [{ placement, model: models[index]! }],
            instances: [],
            surfaceGraphics: [],
            practicalSurfaces: [],
            flames: [],
            fonts: [],
          },
        },
      };
    },
  });
  const scene = new THREE.Scene();
  const groups = prepareFilmEnvironmentDrawGroups(production, scene);
  const root = (entryId: string) => scene.getObjectByName(`environment:draw-groups:${entryId}`);
  const watched: ReturnType<typeof watchDisposal>[] = [];
  try {
    for (let i = 0; i < 7; ++i) {
      groups.place(i + 0.5);
      const current = root(`play-${i}`);
      assert.ok(current !== undefined);
      if (i < 6) watched.push(watchDisposal(current));
    }
    assert.equal(root("play-0"), undefined, "the oldest retained entry is evicted");
    assert.equal(watched[0]!.total() > 0, true, "the evicted entry's own resources are disposed");
    assert.equal(watched[1]!.total(), 0, "a surviving entry keeps its resources");
    assert.ok(root("play-6") !== undefined);
  } finally {
    groups.dispose();
  }
  for (const entry of watched.slice(1)) assert.ok(entry.total() > 0, "final disposal releases retained entries");
  const beforeRepeat = scene.children.length;
  groups.dispose();
  assert.equal(scene.children.length, beforeRepeat);
});
