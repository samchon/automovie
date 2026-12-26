import { AutoMovieMotionPosture } from "@automovie/motions";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { type ISceneRecipe, START, mark } from "../catalog/stage";
import { recipe } from "../recipes/everyday-pour-drink";
import { draw, type IInspection } from "./draw";
import { prepare } from "./prepare";

test("plays the cup filling channel through mesh deformation and repeats an earlier seek", async (): Promise<void> => {
  const cup = recipe(1).props?.find(({ model }) => model.id === "cup");
  assert.ok(cup);
  const study: ISceneRecipe = {
    actors: [],
    props: [{ ...cup, fixed: true }],
    statements: [
      AutoMovieMotionPosture.play({
        id: "level", body: "cup", from: START, pace: { type: "eased" },
        keys: [
          { when: 0, values: [{ of: "filling", value: 0 }] },
          { when: 1, values: [{ of: "filling", value: 0.1 }] },
        ],
      }),
    ],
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
