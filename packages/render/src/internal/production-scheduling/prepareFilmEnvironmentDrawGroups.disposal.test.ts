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
  try {
    groups.place(0.5);
    const first = root("play-0");
    assert.ok(first !== undefined);
    assert.equal(first.getObjectByName("a-1") !== undefined, true);
    assert.equal(first.getObjectByName("a-2") === undefined, true);

    groups.place(1.5);
    assert.equal(first.parent, null, "the abandoned group root is removed");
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
  const after = scene.children.length;
  groups.dispose();
  assert.equal(scene.children.length, after, "repeated disposal releases nothing again");
});
