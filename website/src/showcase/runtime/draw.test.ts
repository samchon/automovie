import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../catalog/stage";
import { recipe } from "../recipes/everyday-pour-drink";
import { draw, type IInspection } from "./draw";
import { prepare } from "./prepare";

function fillCup() {
  return AutoMovieMotionPosture.play({
    id: "level", body: "cup", from: START, pace: { type: "eased" },
    keys: [
      { when: 0, values: [{ of: "filling", value: 0 }] },
      { when: 1, values: [{ of: "filling", value: 0.1 }] },
    ],
  });
}

test("plays the cup filling channel through mesh deformation and repeats an earlier seek", async (): Promise<void> => {
  const cup = recipe(1).props?.find(({ model }) => model.id === "cup");
  assert.ok(cup);
  const study: ISceneRecipe = {
    actors: [],
    props: [{ ...cup, fixed: true }],
    statements: [fillCup()],
    end: mark("level/end"),
    events: [{ id: "level/end", label: "End of filling" }],
    checks: ["Check the change of level."],
  };
  const session = prepare("levelStudy", structuredClone(study));
  let inspection: IInspection | undefined;
  const scene = draw(structuredClone(session.data), (review) => { inspection = review; }, session.close);
  try {
    assert.ok(inspection);
    assert.deepEqual(inspection.findings.slice(0, session.data.findings.length), session.data.findings);
    assert.deepEqual(scene.events, [{ id: "level/end", label: "End of filling", seconds: 1 }]);
    const body = scene.scene.getObjectByName("cup");
    assert.ok(body);
    async function level(second: number): Promise<number[]> {
      await scene.seek(second);
      const positions: number[] = [];
      body!.traverse((object) => {
        if (object instanceof THREE.Mesh && object.name === "contents")
          positions.push(...object.geometry.getAttribute("position").array);
      });
      return positions;
    }
    const empty = await level(0);
    const full = await level(1);
    const rising = await level(0.33);
    assert.ok(full.length && rising.length);
    assert.ok(full.every(Number.isFinite) && rising.every(Number.isFinite));
    assert.notDeepEqual(rising, empty);
    assert.notDeepEqual(rising, full);
    assert.deepEqual(await level(0), empty);
    assert.deepEqual(await level(1), full);
  } finally {
    scene.dispose();
  }
});

test("reads a held contact between events and never reuses a force at a different time", async (): Promise<void> => {
  const cup = recipe(1).props?.find(({ model }) => model.id === "cup");
  assert.ok(cup);
  const session = prepare("heldStudy", {
    actors: [],
    props: [{ ...cup, start: place(0, 0, 0) }],
    statements: [
      fillCup(),
      AutoMovieMotionContact.rest({
        id: "base", from: START, a: FLOOR, stance: FREE, lasts: mark("start", 0.75),
        b: {
          type: "offset", from: frame("cup"),
          by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } },
        },
      }),
    ],
    end: mark("level/end"),
    events: [{ id: "level/end", label: "End of filling" }],
    checks: ["Check contact before and after release."],
  });
  const readings: number[] = [];
  let force = false;
  const scene = draw(structuredClone(session.data), () => {}, session.close, {
    type: "worker", requested: () => force,
    async read(second) {
      readings.push(second);
      return session.readLoads(second);
    },
  });
  try {
    async function kinds(second: number): Promise<string[]> {
      const marks = scene.prepareMarks!((kind) => kind === "contact" || (force && kind === "force"));
      await scene.seek(second);
      scene.scene.updateMatrixWorld(true);
      return marks(second).map(({ kind }) => kind).sort();
    }
    assert.deepEqual(await kinds(0.33), ["contact"]);
    assert.deepEqual(readings, []);
    force = true;
    assert.deepEqual(await kinds(0.33), ["contact", "force"]);
    assert.deepEqual(await kinds(1), []);
    assert.deepEqual(await kinds(0.33), ["contact", "force"]);
    assert.deepEqual(readings, [0.33, 1, 0.33]);
  } finally {
    scene.dispose();
  }
});
