import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraChartCreation, IAutoMovieRecoveryTrackPair } from "@automovie/interface";

import { arrangeRecoverySceneFixture } from "../test/recovery/arrangeRecoverySceneFixture";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";
import { arrangeRecoveryCameraScene } from "./arrangeRecoveryCameraScene";

describe("arrangeRecoveryCameraScene", (): void => {
  test("gives what the views in that order would have given", (): void => {
    const source = arrangeRecoverySceneFixture([[0, 0], [0, 1], [0, 2]]),
      target = arrangeRecoverySceneFixture([[0, 2], [0, 0], [0, 1]]);
    const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = requireRecoveryValue(admitRecoveryCameraScene(source.input));
    const result = arrangeRecoveryCameraScene({ ...source.input, seedViews: [0, 2] }, source.features, charts, source.pairs, [2, 0, 1]);
    assert.deepEqual(result.input, { ...target.input, seedViews: [1, 0] });
    assert.deepEqual(result.features, target.features);
    assert.deepEqual(result.charts, requireRecoveryValue(admitRecoveryCameraScene(target.input)));
    // The order of the matches of a turned pair follows its first view.
    function sort(pairs: readonly IAutoMovieRecoveryTrackPair[]): IAutoMovieRecoveryTrackPair[] {
      return pairs.map((pair: IAutoMovieRecoveryTrackPair): IAutoMovieRecoveryTrackPair => ({
        ...pair,
        forward: pair.forward.slice().sort((one, other): number => one.firstIndex - other.firstIndex),
        reverse: pair.reverse.slice().sort((one, other): number => one.firstIndex - other.firstIndex),
      }));
    }
    assert.deepEqual(sort(result.pairs), sort(target.pairs));
  });
});
