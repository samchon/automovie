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
  for (const resource of [...materials, ...geometries])
    resource.addEventListener("dispose", () => {
      counts.set(resource, (counts.get(resource) ?? 0) + 1);
    });
  return {
    materials,
    geometries,
    counts,
    total(): number {
      return [...counts.values()].reduce((sum, value) => sum + value, 0);
    },
    eachDisposed(count: number): void {
      for (const resource of [...materials, ...geometries])
        assert.equal(counts.get(resource) ?? 0, count, `${resource.type} dispose events`);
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
  watched!.eachDisposed(1);
  const beforeRepeat = scene.children.length;
  groups.dispose();
  assert.equal(scene.children.length, beforeRepeat, "repeated disposal releases nothing again");
  assert.equal(watched!.total(), disposedAfterClose, "repeated disposal releases no resource again");
  watched!.eachDisposed(1);
});

test("refreshes ordered warnings, restores the last good second and retires after a throwing detach", () => {
  const base = createTestProduction([{ shot: "stage", duration: 4 }]);
  const model = createModel();
  const issue = (reason: string) => ({
    path: ["stage", reason], kind: "constraint", severity: "warning", reason,
  });
  const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
    layer(entryId: string, seconds: number) {
      if (seconds === 2) return {
        success: false, value: null, errors: [issue("first"), issue("second")], warnings: [issue("extra")],
      };
      return {
        success: true, warnings: seconds === 3 ? [] : [issue(seconds === 0 ? "opening" : "late")],
        value: {
          type: "play", entryId,
          view: {
            shotId: "stage", shotSecond: seconds, media: [],
            draws: [{ placement: "stand", model }], instances: [],
          },
        },
      };
    },
  });
  const scene = new THREE.Scene();
  const groups = prepareFilmEnvironmentDrawGroups(production, scene);
  const messages = (second: number) => {
    groups.place(second);
    return groups.diagnostics().findings.map(({ message }) => message);
  };
  assert.deepEqual(messages(0), ["opening"]);
  const root = scene.getObjectByName("environment:draw-groups:play-0")!;
  const watched = watchDisposal(root);
  assert.ok(watched.geometries.length > 0);
  assert.deepEqual(messages(1), ["late"]);
  assert.deepEqual(messages(2), ["first", "second", "extra"]);
  assert.equal(root.visible, false);
  assert.deepEqual(messages(1), ["late"]);
  assert.equal(root.visible, true);
  assert.deepEqual(messages(3), []);
  const failure = new Error("detach");
  root.addEventListener("removed", (): void => { throw failure; });
  assert.throws(() => groups.dispose(), (error: unknown): boolean => error === failure);
  groups.dispose();
  watched.eachDisposed(1);
  assert.equal(root.parent, null);
});

test("separates practical cue tuples and reapplies after a throwing cut restore", () => {
  const base = createTestProduction([{ shot: "panel", duration: 2 }, { shot: "cut", duration: 2 }]);
  const source = createModel();
  const draws = ["panel", "panel\0slot"].map((placement, i) => ({
    placement,
    model: {
      ...source, id: "panel-" + i,
      materials: [
        { ...source.materials[0]!, id: "red", baseColor: { r: 1, g: 0, b: 0, a: 1, hex: null } },
        { ...source.materials[0]!, id: "green", baseColor: { r: 0, g: 1, b: 0, a: 1, hex: null } },
      ],
      parts: [{ ...source.parts[0]!, id: i === 0 ? "slot\0face" : "face", material: "red" }],
    },
  }));
  const production = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
    layer(entryId: string, seconds: number) {
      const draw = draws[seconds < 1 ? 0 : 1]!;
      return { success: true, value: { type: "play", entryId, view: {
        shotId: "panel", shotSecond: seconds, draws, instances: [],
        practicalSurfaces: [{ node: draw.placement, part: draw.model.parts[0]!.id, material: "green" }],
      } } };
    },
  });
  const scene = new THREE.Scene();
  const groups = prepareFilmEnvironmentDrawGroups(production, scene);
  try {
    groups.place(0.5);
    const panels = draws.map(({ placement }) => {
      const face = scene.getObjectByName(placement)?.getObjectByProperty("type", "Mesh");
      assert.ok(face instanceof THREE.Mesh);
      return face;
    });
    const colors = () => panels.map((face) => face.material.color.getHexString());
    assert.deepEqual(colors(), ["00ff00", "ff0000"]);
    groups.place(1.5);
    assert.deepEqual(colors(), ["ff0000", "00ff00"]);
    groups.place(0.5);
    assert.deepEqual(colors(), ["00ff00", "ff0000"]);
    const face = panels[0]!;
    let material: THREE.Material = face.material;
    const fault = new Error("restore");
    Object.defineProperty(face, "material", {
      configurable: true, get: () => material,
      set(value: THREE.Material) { material = value; throw fault; },
    });
    assert.throws(() => groups.place(2.5), (error) => error === fault);
    Object.defineProperty(face, "material", { configurable: true, writable: true, value: material });
    assert.deepEqual(colors(), ["ff0000", "ff0000"]);
    groups.place(0.5);
    assert.deepEqual(colors(), ["00ff00", "ff0000"]);
  } finally {
    groups.dispose();
  }
});

test("keeps mounted resources through a failed mount and disposes them once on close", () => {
  const model: IAutoMovieModel = { ...createModel(), id: "mount-failure-model" };
  const base = createTestProduction([{ shot: "a", duration: 2 }, { shot: "b", duration: 2 }]);
  const refused: string[] = [];
  const production: IAutoMovieProductionReader = Object.assign(Object.create(base) as IAutoMovieProductionReader, {
    layer(entryId: string, seconds: number) {
      if (entryId === "play-1") {
        refused.push(entryId);
        return {
          success: false as const, value: null,
          errors: ["mount", "draw"].map((reason) => ({ path: ["layer"], reason })),
          warnings: [{ path: ["layer"], reason: "late" }],
        };
      }
      const placement = "a-1";
      return {
        success: true as const,
        value: {
          type: "play" as const,
          entryId,
          view: {
            shotId: entryId,
            shotSecond: seconds,
            environment: {
              id: "env-mount-failure",
              key: entryId,
              spaces: [],
              placements: [{
                id: placement, entryId: placement, path: [placement], iterations: [],
                frame: FRAME, model: null, bounds: null, anchored: false, anchoredParts: [],
              }],
            },
            draws: [{ placement, model }],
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
  groups.place(0.5);
  const mounted = scene.getObjectByName("environment:draw-groups:play-0");
  assert.ok(mounted !== undefined);
  const watched = watchDisposal(mounted);
  try {
    groups.place(1.5);
    assert.deepEqual(refused, []);
    watched.eachDisposed(0);
    assert.equal(mounted.visible, true);
    groups.place(2.5);
    assert.deepEqual(refused, ["play-1"]);
    assert.deepEqual(groups.diagnostics().findings.map(({ message }) => message), ["mount", "draw", "late"]);
    assert.equal(mounted.visible, false);
    watched.eachDisposed(0);
    assert.ok(mounted.parent !== null, "the previously mounted entry keeps its resources");
    groups.place(0.5);
    assert.deepEqual(groups.diagnostics().findings, []);
    watched.eachDisposed(0);
    assert.equal(mounted.visible, true);
  } finally {
    groups.dispose();
  }
  watched.eachDisposed(1);
  groups.dispose();
  watched.eachDisposed(1);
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
    watched[0]!.eachDisposed(1);
    watched[1]!.eachDisposed(0);
    assert.ok(root("play-6") !== undefined);
  } finally {
    groups.dispose();
  }
  for (const entry of watched.slice(1)) entry.eachDisposed(1);
  const beforeRepeat = scene.children.length;
  groups.dispose();
  assert.equal(scene.children.length, beforeRepeat);
  for (const entry of watched) entry.eachDisposed(1);
});
