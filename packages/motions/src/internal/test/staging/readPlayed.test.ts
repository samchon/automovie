import type { AutoMovieCompilerSide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../../statement/ORIGIN";
import { assertInRange } from "./assertInRange";
import { assertNear } from "./assertNear";
import { initialFrames } from "./initialFrames";
import { placeReacher } from "./placeReacher";
import { playActs } from "./playActs";
import { readPlayed } from "./readPlayed";
import { REACHER_HEIGHT } from "./REACHER_HEIGHT";

test("read the three joints and frames from one sample per instant and side of each play", (): void => {
  const make = (lift: number) => {
    const body = placeReacher({ id: "bar", at: ORIGIN, length: 0.25, values: { lift } });
    const source = playActs({ seconds: 1, gravity: 0, bodies: [body], statements: [] });
    const initial = initialFrames(body);
    const { y, z } = initial("tip").position;
    const first = lift * Math.PI / 180;
    const last = (lift - 80) * Math.PI / 180;
    assertNear(y, REACHER_HEIGHT + 0.25 * (Math.sin(first) + Math.sin(last)), "two bar height", 1e-10);
    assertNear(z, 0.25 * (Math.cos(first) + Math.cos(last)), "two bar reach", 1e-10);
    for (const part of [null, "near", "far", "tip"])
      assert.deepEqual(initial(part), source.frame("bar", part, 0));
    const requests: (readonly [number, AutoMovieCompilerSide])[] = [];
    const played = readPlayed({
      ...source,
      reader: {
        batch: (batch) => source.reader.batch(batch),
        read(request) {
          requests.push([request.second, request.side ?? "right"]);
          return source.reader.read(request);
        },
      },
    });
    return { source, played, requests, lift };
  };
  const a = make(10);
  const b = make(30);
  const times = [[1, "left"], [0, "right"], [0.5, "right"], [0.5, "left"], [0, "left"]] as const;
  for (const [second, side] of times)
    for (const { source, played, lift } of [a, b]) {
      const sample = source.reader.read({ second, side });
      const frame = source.pose("bar", sample)("tip");
      assert.deepEqual(played.frame("bar", "tip", second, side), frame);
      assert.equal(played.value("bar", "lift", second, undefined, side), lift);
      assert.throws(() => played.frame("bar", "missing", second, side), /has no missing/);
      assert.deepEqual(played.pose("bar", second, side)("tip"), frame);
    }
  for (const { played, requests } of [a, b]) {
    assert.deepEqual(requests, times);
    assertInRange(played, "bar", 0, 1);
    assert.equal(requests.length, times.length + 200);
  }
});
