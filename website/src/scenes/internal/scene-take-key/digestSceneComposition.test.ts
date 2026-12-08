import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SCENES, SceneTake } from "@automovie/gallery";
import type { IPlaygroundComposition, IScene } from "@automovie/gallery";
import { digestSceneComposition } from "./digestSceneComposition";

/** A composition whose one performer walks with the given parameters. */
function walking(params: Record<string, unknown>, body: string = "average"): IPlaygroundComposition {
  return {
    version: 3,
    seed: "scene",
    performers: [{ subject: "a", body, x: 0, z: 0, yaw: 0, proficiency: "trained", actions: [{ name: "walk", params }] }],
    mutuals: [],
  };
}

/** Whether two parameter sets give their compositions one digest. */
function same(left: Record<string, unknown>, right: Record<string, unknown>): boolean {
  return digestSceneComposition(walking(left)) === digestSceneComposition(walking(right));
}

describe("digestSceneComposition", () => {
  test("gives equal compositions one digest, whichever object carries them", () => {
    const composition: IPlaygroundComposition = walking({ speed: 1, path: [0, { x: 1 }], samples: new Float64Array([1, 2]) });
    assert.equal(digestSceneComposition(composition), digestSceneComposition(structuredClone(composition)));
  });

  test("gives a composition changed in any field another digest", () => {
    const base: IPlaygroundComposition = walking({ speed: 1 });
    const digest: string = digestSceneComposition(base);
    for (const changed of [{ ...base, seed: "scene2" }, walking({ speed: 2 }), walking({ speed: 1 }, "tall")])
      assert.notEqual(digestSceneComposition(changed), digest);
  });

  test("names every value kind apart from the others", () => {
    const pairs: [Record<string, unknown>, Record<string, unknown>][] = [
      [{ n: 1 }, { n: "1" }],
      [{ n: true }, { n: 1 }],
      [{ n: false }, { n: 0 }],
      [{ n: null }, { n: undefined }],
      [{ n: null }, { n: 0 }],
      [{ n: undefined }, {}],
      [{ n: [1] }, { n: { 0: 1 } }],
      [{ n: [[1], 2] }, { n: [1, [2]] }],
      [{ n: [] }, { n: {} }],
      [{ ab: "c" }, { a: "bc" }],
      [{ n: new Float64Array([1, 2]) }, { n: [1, 2] }],
      [{ n: new Float64Array([1, 2]) }, { n: { 0: 1, 1: 2 } }],
      [{ n: new Float64Array([1]) }, { n: new Float32Array([1, 0]) }],
      [{ n: new Float64Array([1, 2]) }, { n: new Float64Array([1, 3]) }],
    ];
    for (const [left, right] of pairs) assert.equal(same(left, right), false);
  });

  test("walks a typed array by its elements, wherever its buffer starts", () => {
    const buffer: Float64Array = new Float64Array([9, 1, 2]);
    assert.equal(same({ n: buffer.subarray(1) }, { n: new Float64Array([1, 2]) }), true);
  });

  test("recomputes, never confuses, equal compositions written another way", () => {
    assert.equal(same({ a: 1, b: 2 }, { b: 2, a: 1 }), false);
    assert.equal(same({ n: -0 }, { n: 0 }), false);
  });

  test("encodes every take of every scene the site holds, and names distinct takes apart", () => {
    const named: Map<string, IPlaygroundComposition> = new Map();
    let encoded: number = 0;
    for (const scene of SCENES) {
      const composition: IPlaygroundComposition | null = scene.composition;
      // Only a planned scene lacks a composition, and it holds no take to encode.
      if (composition === null) {
        assert.deepEqual(scene.takes, [], `${scene.id} has takes but no composition`);
        continue;
      }
      scene.takes.forEach((take: IScene.ITake, index: number): void => {
        ++encoded;
        const performed: IPlaygroundComposition = SceneTake.apply(composition, take);
        const digest: string = digestSceneComposition(performed);
        const other: IPlaygroundComposition | undefined = named.get(digest);
        // One digest may name only compositions that are deeply equal.
        if (other !== undefined) assert.deepEqual(performed, other, `${scene.id}#${index}`);
        else named.set(digest, performed);
      });
    }
    assert.ok(encoded > 0, "the site holds takes to encode");
  });

  test("refuses a value it cannot encode instead of skipping it", () => {
    class Point {
      public x: number = 1;
    }
    const cases: [unknown, string][] = [
      [(): number => 1, "[object Function]"],
      [new Map([["k", 1]]), "[object Map]"],
      [new Set([1]), "[object Set]"],
      [new Point(), "[object Object]"],
      [new Date(0), "[object Date]"],
      [Symbol("s"), "[object Symbol]"],
      [1n, "[object BigInt]"],
    ];
    for (const [value, kind] of cases)
      assert.throws(() => digestSceneComposition(walking({ n: value })), {
        message: `The take key cannot encode ${kind} in a composition`,
      });
    const hidden: symbol = Symbol("hidden");
    assert.throws(() => digestSceneComposition(walking({ [hidden]: 1 })), {
      message: "The take key cannot encode the accessor or symbol key Symbol(hidden) in a composition",
    });
    const lazy: Record<string, unknown> = Object.defineProperty({}, "n", { enumerable: true, get: (): number => 1 });
    assert.throws(() => digestSceneComposition(walking(lazy)), {
      message: "The take key cannot encode the accessor or symbol key n in a composition",
    });
  });
});
