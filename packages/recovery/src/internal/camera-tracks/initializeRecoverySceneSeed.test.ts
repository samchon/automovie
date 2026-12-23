import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryLinkedTrack,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";

import { createRecoverySceneNumericalFixture } from "../test/recovery/createRecoverySceneNumericalFixture";
import { admitRecoveryCameraScene } from "../camera-estimation/admitRecoveryCameraScene";
import { linkRecoveryCameraTracks } from "../image-descriptors/linkRecoveryCameraTracks";
import { initializeRecoverySceneSeed } from "./initializeRecoverySceneSeed";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("initializeRecoverySceneSeed", (): void => {
  // Views zero and one share points 0-23 of the visibility chain, and the
  // second camera sits at a unit baseline from the first.
  const fixture = createRecoverySceneNumericalFixture();
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(fixture.input));
  const tracks: IAutoMovieRecoveryLinkedTrack[] =
    requireRecoveryValue(linkRecoveryCameraTracks(fixture.features, fixture.pairs, fixture.input.budget)).tracks;
  const truth: IAutoMovieRecoveryMapPose = fixture.poses[1];
  function seed(pairs: readonly IAutoMovieRecoveryTrackPair[]): IAutoMovieRecoveryCameraPairEstimate {
    return requireRecoveryValue(initializeRecoverySceneSeed(fixture.input, fixture.features, charts, pairs, tracks, (): undefined => undefined));
  }
  function identity(view: number, feature: number): number {
    return fixture.identities[view][feature];
  }

  test("qualifies the generating relative pose from the reciprocal track-linked matches", (): void => {
    const result: IAutoMovieRecoveryCameraPairEstimate = seed(fixture.pairs);
    assert.equal(result.success, true, result.refusalReasons.join());
    assert.ok(
      result.pose !== null &&
        result.pose.rotation.every((value: number, at: number): boolean => Math.abs(value - truth.rotation[at]) <= 1e-6) &&
        result.pose.translation.every((value: number, at: number): boolean => Math.abs(value - truth.translation[at]) <= 1e-6),
      JSON.stringify(result.pose),
    );
    assert.ok(
      result.matches.every((match) => identity(0, match.firstFeatureIndex) === identity(1, match.secondFeatureIndex)),
      "only same-identity matches",
    );
  });

  test("drops a forward match without its reverse", (): void => {
    const pair: IAutoMovieRecoveryTrackPair | undefined = fixture.pairs.find((item) => item.first === 0 && item.second === 1);
    assert.ok(pair !== undefined);
    const dropped = pair.forward[0];
    const pairs: IAutoMovieRecoveryTrackPair[] = fixture.pairs.map((item) =>
      item === pair
        ? {
            ...item,
            reverse: item.reverse.filter((match) => !(match.secondIndex === dropped.firstIndex && match.firstIndex === dropped.secondIndex)),
          }
        : item,
    );
    const all: number = seed(fixture.pairs).matches.length;
    const result: IAutoMovieRecoveryCameraPairEstimate = seed(pairs);
    assert.equal(result.matches.length, all - 1);
    assert.ok(!result.matches.some((match) => match.firstFeatureIndex === dropped.firstIndex), "the one-way match is gone");
  });

  test("measures the pair in the other direction with the inverse motion", (): void => {
    const result: IAutoMovieRecoveryCameraPairEstimate = requireRecoveryValue(
      initializeRecoverySceneSeed(fixture.input, fixture.features, charts, fixture.pairs, tracks, (): undefined => undefined, [1, 0]),
    );
    assert.ok(result.success, result.refusalReasons.join());
    // X1 = R' X2 - R' t at a unit baseline.
    for (const row of [0, 1, 2]) {
      let shift: number = 0;
      for (const column of [0, 1, 2]) {
        assert.ok(Math.abs(result.pose.rotation[3 * row + column]! - truth.rotation[3 * column + row]!) <= 1e-6);
        shift -= truth.rotation[3 * column + row]! * truth.translation[column]!;
      }
      assert.ok(Math.abs(result.pose.translation[row]! - shift) <= 1e-6);
    }
  });

  test("refuses a scene without seed matches", (): void => {
    assert.throws(() => seed(fixture.pairs.filter((item) => !(item.first === 0 && item.second === 1))), /matches of the seed views are required/u);
  });
});
