import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderRestLayers } from "./orderRestLayers";

describe("the order in which parts that lie on each other settle", (): void => {
  /** Part `upper` lies over part `lower`, which keeps still. */
  const over = (upper: number, lower: number) => ({ first: upper, second: lower, rule: { still: 1 as const } });

  test("goes up a chain that is listed backwards, and reads each pair once", (): void => {
    for (const links of [8, 16]) {
      let reads = 0;
      let walks = 0;
      const pairs = Array.from({ length: links }, (_, k) => {
        const own = over(k + 1, k);
        return {
          get first(): number {
            ++reads;
            return own.first;
          },
          second: own.second,
          rule: own.rule,
        };
      }).reverse();
      const layers = orderRestLayers(links + 1, {
        [Symbol.iterator]: () => {
          ++walks;
          return pairs[Symbol.iterator]();
        },
      });
      assert.deepEqual(layers, Array.from({ length: links + 1 }, (_, matter) => [matter]));
      assert.deepEqual([reads, walks], [links, 1]);
    }
  });

  test("takes groups that do not touch side by side", (): void => {
    // Two towers of three and two, and one part alone.
    const layers = orderRestLayers(6, [over(2, 1), over(1, 0), over(4, 3)]);
    assert.ok(layers);
    assert.deepEqual(layers.map((own) => [...own].sort((a, b) => a - b)), [[0, 3, 5], [1, 4], [2]]);
  });

  test("gives for every set of pairs what looking again at all parts each time gives", (): void => {
    const count = 4;
    const all = Array.from({ length: count }, (_, upper) => upper).flatMap((upper) =>
      Array.from({ length: count }, (_, lower) => lower)
        .filter((lower) => lower !== upper)
        .map((lower) => over(upper, lower)));
    /** The parts of which all below are placed, again and again. */
    const reference = (pairs: readonly ReturnType<typeof over>[]): number[][] | null => {
      const waiting = new Set(Array.from({ length: count }, (_, part) => part));
      const layers: number[][] = [];
      while (waiting.size > 0) {
        const active = [...waiting].filter((part) => pairs.every(({ first, second }) => first !== part || !waiting.has(second)));
        if (active.length === 0 || active.length === count) return null;
        layers.push(active);
        for (const part of active) waiting.delete(part);
      }
      return layers;
    };
    for (let mask = 0; mask < 2 ** all.length; ++mask) {
      const pairs = all.filter((_, k) => Math.floor(mask / 2 ** k) % 2 === 1);
      const found = orderRestLayers(count, pairs);
      assert.deepEqual(found && found.map((own) => [...own].sort((a, b) => a - b)), reference(pairs), `pairs ${mask}`);
    }
  });

  test("counts a pair that is named twice once", (): void => {
    assert.deepEqual(orderRestLayers(2, [over(1, 0), over(1, 0), { first: 0, second: 1, rule: { still: 0 } }]), [[0], [1]]);
  });

  test("finds none for a circle, a pair that exchanges forces, or parts that settle together", (): void => {
    assert.equal(orderRestLayers(4, [over(1, 0), over(2, 1), over(0, 2)]), null);
    assert.equal(orderRestLayers(5, [over(4, 3), over(1, 0), over(2, 1), over(1, 2)]), null);
    assert.equal(orderRestLayers(2, [{ first: 0, second: 1, rule: { still: null } }]), null);
    assert.equal(orderRestLayers(3, [{ first: 1, second: 1, rule: { still: null } }]), null);
  });
});
