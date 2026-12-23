import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieDialogueMouthTrack,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import { createDialogueMouthRecord } from "./createDialogueMouthRecord";
import type { IDialogueMouthRecord } from "./IDialogueMouthRecord";
import { readDrawnDialogueMouths } from "./readDrawnDialogueMouths";

describe("createDialogueMouthRecord", (): void => {
  const track: IAutoMovieDialogueMouthTrack = {
    fps: 24,
    lines: [
      {
        line: "ann-1",
        actor: "ann",
        startFrame: 10,
        endFrame: 13,
        jaw: [0, 6, 12],
        ranges: null,
      },
    ],
  };

  test("records each actor's last jaw read in first-read order", (): void => {
    const record: IDialogueMouthRecord = createDialogueMouthRecord(track);
    assert.equal(record.read.size, 0);
    assert.equal(record.mouths.jaw("ann", 11 / 24), 6);
    record.mouths.jaw("bob", 11 / 24);
    assert.equal(record.mouths.jaw("ann", 12 / 24), 12);
    assert.deepEqual([...record.read.keys()], ["ann", "bob"]);
    assert.equal(record.read.get("ann")?.jaw, 12);
    assert.equal(record.read.get("ann")?.visemes, undefined);
  });

  test("records a copy of the visemes, so changing the returned weights leaves it", (): void => {
    const record: IDialogueMouthRecord = createDialogueMouthRecord(track);
    const weights: IAutoMovieHumanVisemeWeights = record.mouths.visemes(
      "ann",
      11 / 24,
    );
    const recorded: IAutoMovieHumanVisemeWeights | undefined =
      record.read.get("ann")?.visemes;
    assert.deepEqual(recorded, weights);
    assert.notEqual(recorded, weights);
    weights.aa = 1;
    assert.notEqual(record.read.get("ann")?.visemes?.aa, 1);
  });

  test("hands a subject the channels of its own body while it speaks", (): void => {
    const record: IDialogueMouthRecord = createDialogueMouthRecord({
      ...track, lines: [{ ...track.lines[0]!, channels: [{ channel: "beak", closed: 1, open: 3 }] }],
    });
    // A jaw of 6 mm is half of the widest one.
    assert.deepEqual(record.mouths.channels("ann", 11 / 24), { beak: 2 });
    assert.deepEqual(record.mouths.channels("bob", 11 / 24), {});
    assert.deepEqual(readDrawnDialogueMouths(record), [
      { actor: "ann", channels: { beak: 2 } }, { actor: "bob", channels: {} },
    ]);
  });

  test("reports the voice effort a subject read and leaves it out when unread", (): void => {
    const record: IDialogueMouthRecord = createDialogueMouthRecord({
      fps: 24,
      lines: [{
        line: "ann-1", actor: "ann", startFrame: 0, endFrame: 2, jaw: [6, 6],
        ranges: [{ startFrame: 0, endFrame: 2, viseme: "aa" }], voiceEffort: 1.25,
      }],
    });
    assert.equal(record.mouths.voiceEffort("ann", 1 / 24), 1.25);
    record.mouths.jaw("bob", 1 / 24);
    assert.deepEqual(readDrawnDialogueMouths(record), [
      { actor: "ann", voiceEffort: 1.25 },
      { actor: "bob", jaw: 0 },
    ]);
  });
});
