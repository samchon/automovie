import type { IAutoMovieRecoveryTrackLinkage } from "@automovie/interface";

import { createRecoveryConflictingSceneFixture } from "../../../../../tooling/test-runner/src/support/recovery/createRecoveryConflictingSceneFixture";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { linkRecoveryCameraTracks } from "./linkRecoveryCameraTracks";

describe("linkRecoveryCameraTracks", (): void => {
  test("reports transitive conflicts in reciprocal image tracks", (): void => {
    const fixture: ReturnType<typeof createRecoveryConflictingSceneFixture> =
      createRecoveryConflictingSceneFixture();
    const linked: IAutoMovieRecoveryTrackLinkage =
      linkRecoveryCameraTracks(
        fixture.features,
        fixture.pairs,
        fixture.input.budget,
      );
    assert.deepStrictEqual(
      [linked.conflictingComponents, linked.tracks.length],
      [1, 70],
      "one conflicting component of two merged tracks",
    );
  });
});
