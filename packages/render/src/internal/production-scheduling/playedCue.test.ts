import type { IAutoMovieCompilerFilm, IAutoMoviePlaybackEvent, IAutoMovieStagedEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createTestProduction } from "../test/engine/createTestProduction";
import { stageTestProduction } from "../test/engine/stageTestProduction";
import { playedCue } from "./playedCue";

const HIT: IAutoMovieStagedEvent = {
  second: 1.5, statement: { path: ["swing"], passes: [] }, kind: "impact", bodies: Int32Array.of(1, 0), relation: -1,
  normal: { x: 1, y: -2, z: 3 }, point: { x: 4, y: 5, z: 6 }, impulse: { x: 7, y: 8, z: 9 }, speed: 2,
};

function event(staged: IAutoMovieStagedEvent): IAutoMovieCompilerFilm.IEvent {
  return {
    id: "swing:impact", entryId: "play-1", shotId: "b", shotSecond: 0.5, filmSecond: 1.5, productionSecond: 1.5, frame: 6,
    action: null, cue: null, footfall: null, interaction: null, staged,
  };
}

describe("playedCue", (): void => {
  test("makes the impact of a staging a cue at the struck surface", (): void => {
    const reader = stageTestProduction(
      createTestProduction(["a", "b"].map((shot) => ({ shot, duration: 1 })), 4), { "play-1": { bodies: ["anvil", "hammer"] } });
    const expected: IAutoMoviePlaybackEvent = {
      id: "swing:impact", kind: "contact", source: "collisionSolver", entry: 1, shot: "b", shotTime: 0.5, time: 0.5, globalTime: 1.5,
      actor: "hammer", target: "anvil", object: null, point: { x: 4, y: 5, z: 6 }, actionIndex: null, reaction: null,
      normal: { x: -1, y: 2, z: -3 }, impulse: { x: 7, y: 8, z: 9 },
    };
    assert.deepEqual(playedCue(event(HIT), reader), expected);
    assert.equal(playedCue(event({ ...HIT, kind: "begin" }), reader), null);
  });
});
