import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { IAutoMovieRecoveryTrackLinkage } from "../contracts";

import { createRecoveryConflictingSceneFixture } from "../test/recovery/createRecoveryConflictingSceneFixture";
import { linkRecoveryCameraTracks } from "./linkRecoveryCameraTracks";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("linkRecoveryCameraTracks", (): void => {
  test("limits label storage to linked observations and keeps the original minimum id", (): void => {
    const fixture = createRecoveryConflictingSceneFixture();
    const image = fixture.features[0]!;
    const pair = fixture.pairs[0]!;
    const counts: number[] = [];
    for (const size of [8, 16]) {
      const features = [image, { ...image, points: [] }, image, image].map((feature) =>
        ({ ...feature, points: feature.points.slice(0, size) }));
      const edge = {
        first: 2,
        second: 3,
        forward: [pair.forward[1]!],
        reverse: [pair.reverse[1]!],
      };
      const allocate = vi.spyOn(Array, "from");
      let linked: IAutoMovieRecoveryTrackLinkage;
      try {
        linked = requireRecoveryValue(linkRecoveryCameraTracks(features, [edge, edge], fixture.input.budget));
        counts.push(allocate.mock.results.reduce((total, result) =>
          total + (result.type === "return" && Array.isArray(result.value) ? result.value.length : 0), 0));
      } finally {
        allocate.mockRestore();
      }
      assert.equal(linked.intersectionMatches, 2);
      assert.equal(linked.linkedObservations, 2);
      assert.deepEqual(linked.tracks, [{
        id: size + 1,
        observations: [2, 3].map((viewIndex) => ({
          viewIndex, featureIndex: 1, pixel: image.points[1]!.point,
        })),
      }]);
      const reverse = { ...edge, first: 3, second: 2, forward: edge.reverse, reverse: edge.forward };
      assert.deepEqual(requireRecoveryValue(linkRecoveryCameraTracks(
        features, [reverse, edge], fixture.input.budget,
      )), linked);
    }
    assert.deepEqual(counts, [2, 2]);
  });

  for (const field of ["maxObservations", "maxTracks"] as const)
    test(`reports the first reciprocal link exceeding ${field}`, (): void => {
      const fixture: ReturnType<typeof createRecoveryConflictingSceneFixture> = createRecoveryConflictingSceneFixture();
      const limited: ReturnType<typeof linkRecoveryCameraTracks> = linkRecoveryCameraTracks(
        fixture.features, fixture.pairs, { ...fixture.input.budget, [field]: 1 },
      );
      assert.ok(!limited.success);
      assert.equal(limited.value, null);
      assert.equal(limited.errors[0]?.path, `$input.budget.${field}`);
      assert.deepEqual(limited.errors[0]?.value, { required: 2, limit: 1 });
      assert.match(limited.errors[0]!.reason, /linked (observation|track) budget exhausted/u);
    });

  test("reports transitive conflicts in reciprocal image tracks", (): void => {
    const fixture: ReturnType<typeof createRecoveryConflictingSceneFixture> =
      createRecoveryConflictingSceneFixture();
    const linked: IAutoMovieRecoveryTrackLinkage =
      requireRecoveryValue(linkRecoveryCameraTracks(
        fixture.features,
        fixture.pairs,
        fixture.input.budget,
      ));
    assert.deepStrictEqual(
      [linked.conflictingComponents, linked.tracks.length],
      [1, 70],
      "one conflicting component of two merged tracks",
    );
  });
});
