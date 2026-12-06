import type { IAutoMovieScheduleCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkCadenceBeats } from "./walkCadenceBeats";

describe("walkCadenceBeats", () => {
  test("keeps only the cues named beat when the track names any", () => {
    const track: readonly IAutoMovieScheduleCue[] = [
      { name: "beat", time: 1 },
      { name: "accent", time: 1.25 },
      { name: "beat", time: 1.5 },
    ];
    assert.deepEqual(walkCadenceBeats({ cue: () => track }, { cue: "drum" }), [1, 1.5]);
  });

  test("takes every instant of a track that names no beat", () => {
    const track: readonly IAutoMovieScheduleCue[] = [
      { name: "step", time: 0.2 },
      { name: "step", time: 0.7 },
    ];
    assert.deepEqual(walkCadenceBeats({ cue: () => track }, { cue: "drum" }), [0.2, 0.7]);
  });

  test("reads the track the cadence names", () => {
    const asked: string[] = [];
    walkCadenceBeats(
      {
        cue: (name: string): readonly IAutoMovieScheduleCue[] => {
          asked.push(name);
          return [];
        },
      },
      { cue: "drum" },
    );
    assert.deepEqual(asked, ["drum"]);
  });
});
