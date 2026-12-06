import type {
  IAutoMovieRecoveryLinkedTrack,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoverySceneCandidate,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { collectRecoverySceneSupport } from "./collectRecoverySceneSupport";

describe("collectRecoverySceneSupport", (): void => {
  const tracks: Map<number, IAutoMovieRecoveryLinkedTrack> = new Map([
    [
      7,
      {
        id: 7,
        observations: [
          { viewIndex: 0, featureIndex: 1, pixel: [1, 1] },
          { viewIndex: 2, featureIndex: 4, pixel: [2, 2] },
        ],
      },
    ],
    [3, { id: 3, observations: [{ viewIndex: 2, featureIndex: 5, pixel: [3, 3] }] }],
  ]);

  function landmark(id: number): IAutoMovieRecoveryMapLandmark {
    // A landmark keeps only the observations of its last fit, not its whole track.
    return { id, point: [0, 0, 1], observations: [] };
  }

  test("groups the whole track of each landmark by view, keyed by landmark position", (): void => {
    const support: IAutoMovieRecoverySceneCandidate[][] = collectRecoverySceneSupport([landmark(7), landmark(3)], tracks, 4);
    assert.deepEqual(
      support.map((view: IAutoMovieRecoverySceneCandidate[]) =>
        view.map((candidate: IAutoMovieRecoverySceneCandidate) => [candidate.landmark, candidate.observation.featureIndex]),
      ),
      [[[0, 1]], [], [[0, 4], [1, 5]], []],
    );
    assert.equal(support[0][0].observation, tracks.get(7)?.observations[0], "observations are shared, not copied");
  });

  test("returns one empty list per view without landmarks", (): void => {
    assert.deepEqual(collectRecoverySceneSupport([], tracks, 3), [[], [], []]);
  });

  test("refuses a landmark without a global track", (): void => {
    assert.throws(() => collectRecoverySceneSupport([landmark(7), landmark(9)], tracks, 3), /lacks global track identity/u);
  });
});
