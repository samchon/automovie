import assert from "node:assert/strict";
import { test } from "vitest";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoverySceneNumericalFixture } from "../test/recovery/createRecoverySceneNumericalFixture";
import { groupRecoveryCameraTracks } from "./groupRecoveryCameraTracks";

test("advances through view offsets once in source order", (): void => {
  const fixture = createRecoverySceneNumericalFixture();
  const first = fixture.features[0]!;
  const counts: number[] = [];
  for (const size of [8, 16]) {
    const features = Array.from({ length: size }, () => ({
      ...first, points: [first.points[0]!],
    }));
    let reads = 0;
    const offsets = new Proxy(Array.from({ length: size + 1 }, (_, i) => i), {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) reads++;
        return Reflect.get(target, key, receiver);
      },
    });
    const nodes = features.map((_, i) => i);
    const result = requireRecoveryValue(groupRecoveryCameraTracks(
      features, offsets, new Set([...nodes].reverse()),
      nodes.slice(1).map((node) => [0, node]), fixture.input.budget,
    ));
    assert.equal(result.tracks.length, 1);
    assert.equal(result.tracks[0]!.id, 0);
    assert.deepEqual(result.tracks[0]!.observations.map((item) => item.viewIndex), nodes);
    counts.push(reads);
  }
  assert.ok(counts[0]! <= 24 && counts[1]! <= 48, counts.join(", "));
});

test("remaps each sparse endpoint once and leaves dense ids in place", (): void => {
  const fixture = createRecoverySceneNumericalFixture();
  const first = fixture.features[0]!;
  for (const size of [8, 16]) {
    for (const width of [1, 4]) {
      const features = Array.from({ length: size }, () => ({
        ...first, points: first.points.slice(0, width),
      }));
      let writes = 0;
      const nodes = features.map((_, i) => i * width + width - 1);
      const links = nodes.slice(1).map((node) => new Proxy<[number, number]>([node, nodes[0]!], {
        set(target, key, value: number) {
          writes++;
          return Reflect.set(target, key, value);
        },
      }));
      const result = requireRecoveryValue(groupRecoveryCameraTracks(
        features, Array.from({ length: size + 1 }, (_, i) => i * width),
        new Set(nodes), links, fixture.input.budget,
      ));
      assert.equal(result.tracks[0]!.id, width - 1);
      assert.equal(result.tracks[0]!.observations.length, size);
      assert.ok(writes <= (width === 1 ? 0 : 2 * links.length));
    }
  }
});
