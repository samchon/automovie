import assert from "node:assert/strict";
import { test } from "vitest";

import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { preparePartBounds } from "./preparePartBounds";

const partOf = (link: number): IClearancePart =>
  ({ link, solids: [], ball: new Float64Array(4), hull: null, span: 0, axes: null, spins: false });

const [HAND, BALL, FLOOR]: readonly IClearancePart[] = [partOf(3), partOf(5), partOf(0)];

const pairOf = (number: number, a: IClearancePart, b: IClearancePart, common: number): IClearancePair =>
  ({ number, type: "apart", a, b, gap: 0, balls: new Float64Array(8), common, read: null });

test("a part is bounded once for a span and for each link from which it is seen", (): void => {
  let span: number = 1;
  const asked: string[] = [];
  const bounds = preparePartBounds(
    // The hand meets both others in the world, and the ball once more as seen from the arm.
    [pairOf(0, HAND!, FLOOR!, -1), pairOf(1, HAND!, BALL!, -1), pairOf(2, HAND!, BALL!, 2)],
    ({ link }, common) => {
      asked.push(`${link} from ${common}`);
      return span * (link + 1) + common / 8;
    },
  );
  const read = (): readonly number[] => [0, 1, 2, 1, 0].map((index) => bounds.of(index));
  const [first, second, third] = [4 + 1 - 0.25, 4 + 6 - 0.25, 4 + 6 + 0.5];
  assert.deepEqual(asked, []);
  assert.deepEqual(read(), [first, second, third, second, first]);
  assert.deepEqual([...asked].sort(), ["0 from -1", "3 from -1", "3 from 2", "5 from -1", "5 from 2"]);

  asked.length = 0;
  span = 2;
  // Before the span is renewed the bounds are those of the old one.
  assert.equal(bounds.of(1), second);
  bounds.renew();
  assert.equal(bounds.of(1), 2 * 4 + 2 * 6 - 0.25);
  assert.deepEqual(asked, ["3 from -1", "5 from -1"]);
});

test("fork shares the (part, common) slot map at N and 2N with independent values and renew cycles", (): void => {
  for (const count of [8, 16]) {
    const parts: readonly IClearancePart[] = Array.from({ length: count + 1 }, (_, i) => partOf(i));
    let pairReads: number = 0;
    const rawPairs: readonly IClearancePair[] = Array.from({ length: count }, (_, i) =>
      pairOf(i, parts[i + 1]!, parts[0]!, -1),
    );
    const watchedPairs: readonly IClearancePair[] = rawPairs.map((p) => ({
      ...p,
      get a(): IClearancePart {
        ++pairReads;
        return p.a;
      },
    }));
    let travelScale: number = 1;
    let bendScale: number = 10;
    let travelCalls: number = 0;
    let bendCalls: number = 0;
    const travels = preparePartBounds(watchedPairs, ({ link }) => {
      ++travelCalls;
      return travelScale * (link + 1);
    });
    assert.equal(pairReads, count, "preparePartBounds reads each pair once");

    // Forking shares the compiled slot map with zero additional pair-array reads.
    const bends = travels.fork(({ link }) => {
      ++bendCalls;
      return bendScale * (link + 1);
    });
    assert.equal(pairReads, count, "fork must not re-read pairs or rebuild slot maps");
    assert.equal(bendCalls, 0, "fork evaluates lazily");

    // Independent value caches and independent renew cycles.
    for (let i: number = 0; i < count; ++i)
      assert.equal(travels.of(i), (i + 2) + 1);
    assert.equal(travelCalls, count + 1);
    assert.equal(bendCalls, 0);

    for (let i: number = 0; i < count; ++i)
      assert.equal(bends.of(i), 10 * ((i + 2) + 1));
    assert.equal(bendCalls, count + 1);

    // Renewing travels does not invalidate bends, and vice versa.
    travelScale = 2;
    travels.renew();
    assert.equal(travels.of(0), 2 * 3);
    assert.equal(bends.of(0), 10 * 3);
    assert.equal(bendCalls, count + 1);

    bendScale = 20;
    bends.renew();
    assert.equal(bends.of(0), 20 * 3);
    assert.equal(travels.of(0), 2 * 3);
  }
});
