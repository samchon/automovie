import type { IPlaygroundComposition } from "@automovie/gallery";
import type { checkSceneTakes } from "@automovie/gallery/checks";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { bakeCache } from "../../build/bakeCache";

function makeComposition(
  extra: Record<string, unknown>,
  reversed: boolean = false,
): IPlaygroundComposition {
  const actions = Array.from({ length: 18 }, (_, index) =>
    reversed
      ? {
          params: {
            note: `step-${index}-${"x".repeat(20)}`,
            index,
            scale: index * 0.125,
            extra,
          },
          name: "stand",
        }
      : {
          name: "stand",
          params: {
            extra,
            index,
            note: `step-${index}-${"x".repeat(20)}`,
            scale: index * 0.125,
          },
        },
  );
  return {
    version: 3,
    seed: "7",
    performers: [
      {
        subject: "a",
        body: "f1",
        x: 0,
        z: 0,
        yaw: 0,
        proficiency: "trained",
        actions,
      },
    ],
    mutuals: [],
  };
}

describe("bakeCache canonical encoding across buffer reallocations", () => {
  test("encodes payloads exceeding 256 bytes and multiple buffer doublings without RangeError", () => {
    // Sweep padding lengths so both tag(1) and writeFloat64(8) cross the 256-byte boundary.
    const seen = new Set<string>();
    for (let pad = 0; pad < 40; ++pad) {
      const composition = makeComposition({ pad, text: "a".repeat(pad) });
      const key = bakeCache.take("fp-reallocation", composition, 24);
      assert.match(key, /^[0-9a-f]{64}$/);
      assert.ok(!seen.has(key), `collision at pad=${pad}`);
      seen.add(key);
    }
  });

  test("preserves tag bytes across the 256-byte reallocation boundary", () => {
    // Construct payloads whose serialized length lands directly across 256 bytes
    // and vary only the primitive tag (null, undefined, false, true) at every offset.
    for (let chars = 95; chars <= 115; ++chars) {
      const prefix = "k".repeat(chars);
      const variants = [null, undefined, false, true] as const;
      const digests = variants.map((value) =>
        bakeCache.take(
          "fp-tag",
          {
            version: 3,
            seed: "1",
            performers: [
              {
                subject: "a",
                body: "m1",
                x: 0,
                z: 0,
                yaw: 0,
                proficiency: "trained",
                actions: [{ name: "stand", params: { prefix, marker: value } }],
              },
            ],
            mutuals: [],
          },
          24,
        ),
      );
      assert.equal(
        new Set(digests).size,
        variants.length,
        `tag lost on buffer growth at chars=${chars}`,
      );
    }
  });

  test("is canonical across object key order and distinguishes -0 from +0 past 256 bytes", () => {
    const forward = makeComposition({ alpha: 1, beta: 0 });
    const reversed = makeComposition({ beta: 0, alpha: 1 }, true);
    const negZero = makeComposition({ alpha: 1, beta: -0 });

    assert.equal(
      bakeCache.take("fp-order", forward, 24),
      bakeCache.take("fp-order", reversed, 24),
    );
    assert.notEqual(
      bakeCache.take("fp-order", forward, 24),
      bakeCache.take("fp-order", negZero, 24),
    );

    const jobA: checkSceneTakes.ITakeJob = {
      id: "scene-long-" + "z".repeat(300),
      index: 0,
      label: "label-" + "y".repeat(300),
    };
    const jobB: checkSceneTakes.ITakeJob = {
      label: jobA.label,
      index: jobA.index,
      id: jobA.id,
    };
    assert.equal(
      bakeCache.check("take-key", "checks-key", jobA),
      bakeCache.check("take-key", "checks-key", jobB),
    );
    assert.notEqual(
      bakeCache.check("take-key", "checks-key", jobA),
      bakeCache.check("take-key", "checks-key", { ...jobA, index: 1 }),
    );
  });
});
