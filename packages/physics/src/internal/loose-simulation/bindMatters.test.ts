import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseCross } from "./ILooseCross";
import { bindMatters } from "./bindMatters";
import { createSearchCache } from "./createSearchCache";

/** Crosses which count the keys they are asked for and the entries they hand out. */
class Watched extends Map<number, ILooseCross> {
  probes = 0;
  visits = 0;

  public override get(key: number): ILooseCross | undefined {
    ++this.probes;
    return super.get(key);
  }

  public override has(key: number): boolean {
    ++this.probes;
    return super.has(key);
  }

  public override keys(): ReturnType<Map<number, ILooseCross>["keys"]> {
    const counted = (): void => { ++this.visits; };
    const inner = super.keys();
    return (function* () {
      for (const key of inner) {
        counted();
        yield key;
      }
    })() as unknown as ReturnType<Map<number, ILooseCross>["keys"]>;
  }
}

/** `count` matters of one triangle each. */
function scene(count: number): Parameters<typeof bindMatters>[0] {
  const triangles = Array.from({ length: count }, (_, m) => [3 * m, 3 * m + 1, 3 * m + 2]);
  return {
    meshes: {
      facets: Uint32Array.from(triangles.flat()),
      edges: Uint32Array.from(triangles.flatMap(([a, b, c]) => [a!, b!, b!, c!, c!, a!])),
    },
    matters: Array.from({ length: count }),
    owners: triangles.flatMap((_, m) => [m, m, m]),
    cords: [],
  } as unknown as Parameters<typeof bindMatters>[0];
}

/** Crosses of the stated pairs among `count` matters, in the stated order. */
function crossing(count: number, pairs: readonly (readonly [number, number])[]): Watched {
  const crosses = new Watched();
  for (const [a, b] of pairs) crosses.set(a * count + b, {} as ILooseCross);
  return crosses;
}

test.each([1, 2, 8, 16])("one stated pair among %i matters is read once and no other pair is asked for", (count): void => {
  const crosses = crossing(count, [[0, count - 1]]);
  const cache = createSearchCache(3 * count);
  bindMatters(scene(count), crosses, cache);
  assert.equal(crosses.probes, 0);
  assert.equal(crosses.visits, 1);
  assert.deepEqual(cache.partners, Array.from({ length: count }, (_, m) =>
    count === 1 ? [0] : m === 0 ? [count - 1] : m === count - 1 ? [0] : []));
  assert.deepEqual(cache.asks, Array.from({ length: count }, (_, m) => m === 0 || m === count - 1));
  // Only the asked matters have their triangles and edges listed.
  assert.equal(cache.matterEdgeIds.filter((ids) => ids !== null).length, Math.min(count, 2));
  // The same crosses asked again are not read.
  bindMatters(scene(count), crosses, cache);
  assert.equal(crosses.visits, 1);
});

test("partners are ascending whatever order the pairs were stated in", (): void => {
  const pairs: readonly (readonly [number, number])[] = [[1, 3], [0, 3], [2, 3], [0, 0], [0, 1]];
  const read = (order: readonly (readonly [number, number])[]) => {
    const cache = createSearchCache(12);
    bindMatters(scene(4), crossing(4, order), cache);
    return cache.partners;
  };
  assert.deepEqual(read(pairs), [[0, 1, 3], [0, 3], [3], [0, 1, 2]]);
  assert.deepEqual(read([...pairs].reverse()), read(pairs));
});
