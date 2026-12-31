import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { collectEvents } from "./collectEvents";

describe("what happened between loose parts", (): void => {
  test("finds where each pair came free in time linear in the hits, at its first hit", (): void => {
    for (const count of [8, 16]) {
      let reads = 0;
      const rule = { statement: 3, friction: 0, sliding: 0, restitution: 0 };
      const meets = Array.from({ length: count }, (_, k) => ({ a: 2 * k, b: 2 * k + 1, rule }));
      const solids = Array.from({ length: 2 * count }, (_, body) => ({ part: { body, link: 0, loose: null } }));
      // Each pair is hit at two places. The first one is where it came free.
      const hits = [0, 1].flatMap((round) =>
        meets.map((own, k) => {
          return {
            get meet() {
              ++reads;
              return own;
            },
            force: [0, 0, 0],
            place: [k, round, 0],
            normal: [0, 1, 0],
            approach: [0, 0, 0],
          };
        }));
      const step = {
        second: 1,
        length: 0.5,
        touches: [],
        hits,
        strikes: [],
        parted: [],
        dropped: [],
        snapped: [],
        loosened: [],
        // Asked backwards, so that a search from the front would read most hits for each.
        freed: [...meets].reverse(),
        laps: [],
        unlapped: [],
        state: {},
      };
      const found = collectEvents(
        { matters: [], movers: [], solids, rigids: [], shifts: [], unlinks: [], joints: [], holds: [] } as unknown as Parameters<typeof collectEvents>[0],
        [{ cuts: [], steps: [step], cases: [] }] as unknown as Parameters<typeof collectEvents>[1],
      );
      const parted = found.events.filter(({ kind }) => kind === "parted");
      assert.deepEqual(parted.map(({ point }) => point), [...meets.keys()].reverse().map((k) => ({ x: k, y: 0, z: 0 })));
      // One read to gather the push of a hit and one to know where its pair was hit.
      assert.equal(reads, 2 * hits.length);
    }
  });
});
