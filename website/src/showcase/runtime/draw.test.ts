import { AutoMovieMotionContact, AutoMovieMotionPosture } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../catalog/stage";
import { recipe } from "../recipes/everyday-pour-drink";
import { draw, type IInspection } from "./draw";
import { prepare, type IPreparedScene } from "./prepare";
import type { IPerformance } from "./types";

function fillCup() {
  return AutoMovieMotionPosture.play({
    id: "level", body: "cup", from: START, pace: { type: "eased" },
    keys: [
      { when: 0, values: [{ of: "filling", value: 0 }] },
      { when: 1, values: [{ of: "filling", value: 0.1 }] },
    ],
  });
}

function prepareCup(): IPreparedScene {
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
  return prepare("levelStudy", structuredClone(study));
}

function cupSnapshot(): IPerformance {
  const session = prepareCup();
  try {
    return structuredClone(session.data);
  } finally {
    session.close();
  }
}

test("releases the study after removal and geometry disposal both fail", (): void => {
  const removed = new Error("Removal failed");
  const retired = new Error("Geometry disposal failed");
  const calls: string[] = [];
  const study = draw(cupSnapshot(), () => {}, () => calls.push("close"));
  const mesh = study.scene.getObjectByProperty("isMesh", true);
  assert.ok(mesh instanceof THREE.Mesh);
  study.scene.children[0]!.addEventListener("removed", () => {
    calls.push("remove");
    throw removed;
  });
  mesh.geometry.addEventListener("dispose", () => {
    calls.push("dispose");
    throw retired;
  });
  assert.throws(study.dispose, (error: unknown) =>
    error instanceof AggregateError && error.errors.length === 2 &&
    error.errors[0] === removed && error.errors[1] === retired);
  assert.equal(study.scene.children.length, 0);
  study.dispose();
  assert.deepEqual(calls, ["remove", "dispose", "close"]);
});

test("releases the study without retrying a failed review", (): void => {
  const failure = new Error("Review failed");
  const calls: string[] = [];
  const data = cupSnapshot();
  assert.throws(() => draw(data, () => {
    calls.push("review");
    throw failure;
  }, () => calls.push("close")), (error: unknown) => error === failure);
  assert.deepEqual(calls, ["review", "close"]);
});

test("releases the study and reports setup before review and close failures", (): void => {
  const data = { ...cupSnapshot(), motion: null };
  const review = new Error("Review failed");
  const close = new Error("Close failed");
  assert.throws(() => draw(data, () => { throw review; }, () => { throw close; }), (error: unknown) =>
    error instanceof AggregateError && error.errors.length === 3 &&
    error.errors[0] instanceof Error && error.errors[0].message === "No motion was returned. Inspect the staging findings." &&
    error.errors[1] === review && error.errors[2] === close);
});

test("plays the cup filling channel through mesh deformation and repeats an earlier seek", async (): Promise<void> => {
  const session = prepareCup();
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
