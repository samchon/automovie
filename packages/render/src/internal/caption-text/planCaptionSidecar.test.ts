import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieScript } from "@automovie/interface";

import { compileTestProduction } from "../test/engine/compileTestProduction";
import { createTestProduction } from "../test/engine/createTestProduction";
import { createTestSchedule } from "../test/engine/createTestSchedule";
import { planCaptionSidecar } from "./planCaptionSidecar";

const base = { temporal: null, interactsWith: [] };

/** A script whose scene "Kitchen" holds beat `a`, captioned, and beat `c`, uncaptioned; beat `b` has no node. */
const SCRIPT: IAutoMovieScript = {
  logline: "",
  theme: "",
  beats: [],
  tree: [
    { ...base, id: "i", parent: null, kind: "intent", payload: { logline: "", theme: "" } },
    { ...base, id: "s", parent: "i", kind: "scene", payload: { interiorExterior: "INT", location: "Kitchen", timeOfDay: "night", description: null } },
    { ...base, id: "na", parent: "s", kind: "beat", payload: { beat: "a", direction: "", dialogue: [], caption: "Kettle hisses." } },
    { ...base, id: "nc", parent: "s", kind: "beat", payload: { beat: "c", direction: "", dialogue: [], caption: null } },
  ],
};

describe("planCaptionSidecar", (): void => {
  test("gives each run of frames on one beat one entry, with its caption and scene slug or null", (): void => {
    // 1 s + 1 s + 0.5 s at 4 fps: frames 0-3, 4-7 and 8-9.
    assert.deepEqual(planCaptionSidecar({ script: SCRIPT, production: createTestProduction([{ shot: "shot:a", duration: 1 }, { shot: "shot:b", duration: 1 }, { shot: "shot:c", duration: 0.5 }], 4) }, (reader) => createTestSchedule(reader, [4, 4, 2])), {
      target: "seq",
      fps: 4,
      frameCount: 10,
      entries: [
        { frameStart: 0, frameEnd: 4, beat: "a", caption: "Kettle hisses.", slug: "INT. KITCHEN - NIGHT" },
        { frameStart: 4, frameEnd: 8, beat: "b", caption: null, slug: null },
        { frameStart: 8, frameEnd: 10, beat: "c", caption: null, slug: "INT. KITCHEN - NIGHT" },
      ],
    });
  });

  test("opens a new entry when a beat returns after another", (): void => {
    const sidecar = planCaptionSidecar({ script: SCRIPT, production: createTestProduction(["shot:a", "shot:b", "shot:a"].map((shot) => ({ shot, duration: 1 })), 2) }, (reader) => createTestSchedule(reader, [2, 2, 2]));
    assert.deepEqual(
      sidecar.entries.map(({ frameStart, frameEnd, beat }) => [frameStart, frameEnd, beat]),
      [
        [0, 2, "a"],
        [2, 4, "b"],
        [4, 6, "a"],
      ],
    );
  });

  test("gives a dissolve's frames to the shot that dominates them", (): void => {
    // b dissolves in over 0.4 s from 0.6 s, so the cut runs 1.6 s: round(6.4) = 6 frames at 4 fps.
    // At 0.75 s b is 0.375 of the way in and a still dominates; at 1.0 s b is fully in.
    const sidecar = planCaptionSidecar({
      script: SCRIPT,
      production: createTestProduction([
        { shot: "shot:a", duration: 0.6, dissolve: 0.4 },
        { shot: "shot:b", duration: 1 },
      ], 4),
    }, (reader) => createTestSchedule(reader, [3, 3], [
      { entry: 1, from: "shot:a", to: "shot:b", kind: "crossDissolve", start: 0.6, end: 1, duration: 0.4 },
    ]));
    assert.equal(sidecar.frameCount, 6);
    assert.deepEqual(
      sidecar.entries.map(({ frameStart, frameEnd, beat }) => [frameStart, frameEnd, beat]),
      [
        [0, 4, "a"],
        [4, 6, "b"],
      ],
    );
  });

  test("refuses a rate that leaves the cut no frame", (): void => {
    assert.throws(() => planCaptionSidecar({
      script: SCRIPT,
      production: compileTestProduction([{ shot: "shot:d", duration: 0.1 }], 4),
    }), /at least one encoded frame/);
  });
});
