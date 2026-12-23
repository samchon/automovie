import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraPairEstimate } from "@automovie/interface";

import { admitRecoveryCameraScene } from "../camera-estimation/admitRecoveryCameraScene";
import { recoveryCancellation } from "../cancellation/recoveryCancellation";
import { linkRecoveryCameraTracks } from "../image-descriptors/linkRecoveryCameraTracks";
import { arrangeRecoverySceneFixture } from "../test/recovery/arrangeRecoverySceneFixture";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { chooseRecoverySceneSeeds } from "./chooseRecoverySceneSeeds";
import type { IRecoverySceneSeed } from "./IRecoverySceneSeed";

describe("chooseRecoverySceneSeeds", (): void => {
  type Fixture = ReturnType<typeof arrangeRecoverySceneFixture>;
  function choose(
    fixture: Fixture,
    open: number[] = fixture.input.views.map((_: unknown, at: number): number => at),
    measured: Map<string, IAutoMovieRecoveryCameraPairEstimate> = new Map(),
    checkpoint: Parameters<typeof chooseRecoverySceneSeeds>[7] = (): undefined => undefined,
  ): ReturnType<typeof chooseRecoverySceneSeeds> {
    return chooseRecoverySceneSeeds(
      fixture.input,
      fixture.features,
      requireRecoveryValue(admitRecoveryCameraScene(fixture.input)),
      fixture.pairs,
      requireRecoveryValue(linkRecoveryCameraTracks(fixture.features, fixture.pairs, fixture.input.budget)).tracks,
      new Set(open),
      measured,
      checkpoint,
    );
  }
  function names(seeds: IRecoverySceneSeed[]): string[] {
    return seeds.map(({ views }: IRecoverySceneSeed): string => views.join());
  }

  test("puts a wide pair before a narrow one and a pair from one place last", (): void => {
    // Views 0 and 1 are one place. Both share 24 points with chain view 1 and
    // with the more distant view 2.
    const seeds: IRecoverySceneSeed[] = requireRecoveryValue(choose(arrangeRecoverySceneFixture([[0, 0], [0, 0], [0, 1], [0, 2]])));
    const worth: number[] = seeds.map(({ estimate }: IRecoverySceneSeed): number =>
      estimate.success ? estimate.consensus.inliers * Math.sin(estimate.consensus.medianParallaxRadians!) ** 2 : -1,
    );
    assert.deepEqual(worth, worth.slice().sort((one: number, other: number): number => other - one));
    assert.equal(seeds.length, 6, "every pair shares enough tracks");
    assert.equal(names(seeds).at(-1), "0,1");
    assert.equal(seeds.at(-1)!.estimate.pose, null, "one place fixes no point");
    assert.ok(names(seeds).indexOf("0,3") < names(seeds).indexOf("0,2"), names(seeds).join(" "));
  });

  test("measures no more pairs than the caller allows, only open views, and none twice", (): void => {
    const fixture: Fixture = arrangeRecoverySceneFixture([[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]]);
    const measured: Map<string, IAutoMovieRecoveryCameraPairEstimate> = new Map();
    fixture.input.budget.maxSeedPairs = 2;
    // Two pairs share 48 points, all others 24 or none.
    assert.deepEqual(names(requireRecoveryValue(choose(fixture, undefined, measured))).sort(), ["1,2", "2,3"]);
    const first: IAutoMovieRecoveryCameraPairEstimate = measured.get("1,2")!;
    const again: IRecoverySceneSeed[] = requireRecoveryValue(choose(fixture, [0, 1, 2], measured));
    assert.ok(names(again).every((name: string): boolean => !/[34]/u.test(name)), names(again).join(" "));
    assert.equal(again.find(({ views }: IRecoverySceneSeed): boolean => views.join() === "1,2")!.estimate, first);
  });

  test("measures the named pair alone, in the named direction", (): void => {
    const fixture: Fixture = arrangeRecoverySceneFixture([[0, 0], [0, 1], [0, 2]]);
    fixture.input.seedViews = [2, 0];
    const [seed, ...rest]: IRecoverySceneSeed[] = requireRecoveryValue(choose(fixture));
    assert.deepEqual([seed!.views, rest], [[2, 0], []]);
    assert.ok(seed!.estimate.success);
    assert.deepEqual(seed!.estimate.sources.map(({ id }): string => id), [fixture.input.views[2]!.id, fixture.input.views[0]!.id]);
  });

  test("measures the best pair for its refusal when none shares enough", (): void => {
    const seeds: IRecoverySceneSeed[] = requireRecoveryValue(choose(arrangeRecoverySceneFixture([[0, 0], [1, 0], [2, 0]])));
    assert.deepEqual(names(seeds), ["0,1"]);
    assert.deepEqual(seeds[0]!.estimate.refusalReasons, ["insufficient-appearance-matches"]);
  });

  test("returns the pairs measured before an interruption", (): void => {
    let started: number = 0;
    const stop: ReturnType<typeof recoveryCancellation> = recoveryCancellation("matching");
    const result: ReturnType<typeof choose> = choose(
      arrangeRecoverySceneFixture([[0, 0], [0, 1], [0, 2]]),
      undefined,
      undefined,
      (phase: string, completed: number): typeof stop | undefined =>
        phase === "camera-qualification" && completed === 0 && ++started === 2 ? stop : undefined,
    );
    assert.ok(!result.success);
    assert.equal(result.errors[0], stop.errors[0]);
    assert.equal(result.value.length, 2);
  });
});
