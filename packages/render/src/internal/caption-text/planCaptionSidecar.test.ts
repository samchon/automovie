import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieScript, IAutoMovieSequenceDisplay, IAutoMovieShotDisplay } from "@automovie/interface";

import { planCaptionSidecar } from "./planCaptionSidecar";

const base = { temporal: null, interactsWith: [] };

/** A script whose scene "Kitchen" holds beat `a`, captioned, and beat `c`, uncaptioned; beat `b` has no node. */
const SCRIPT: IAutoMovieScript = {
  logline: "",
  theme: "",
  cast: [],
  beats: [],
  tree: [
    { ...base, id: "i", parent: null, kind: "intent", payload: { logline: "", theme: "" } },
    { ...base, id: "s", parent: "i", kind: "scene", payload: { interiorExterior: "INT", location: "Kitchen", timeOfDay: "night", description: null } },
    { ...base, id: "na", parent: "s", kind: "beat", payload: { beat: "a", direction: "", dialogue: [], caption: "Kettle hisses." } },
    { ...base, id: "nc", parent: "s", kind: "beat", payload: { beat: "c", direction: "", dialogue: [], caption: null } },
  ],
};

function shot(id: string, duration: number): IAutoMovieShotDisplay {
  return { id, name: null, scene: "scene", camera: "cam", cameraMotion: null, performances: [], objectMotions: [], interactions: [], duration };
}

const SHOTS: IAutoMovieShotDisplay[] = [shot("shot:a", 1), shot("shot:b", 1), shot("shot:c", 0.5)];

function cut(entries: IAutoMovieSequenceDisplay["shots"]): IAutoMovieSequenceDisplay {
  return { id: "seq", name: "seq", fps: 24, shots: entries };
}

function entry(
  id: string,
  transition: IAutoMovieSequenceDisplay["shots"][number]["transition"] = null,
): IAutoMovieSequenceDisplay["shots"][number] {
  return { shot: id, trim: null, transition };
}

describe("planCaptionSidecar", (): void => {
  test("gives each run of frames on one beat one entry, with its caption and scene slug or null", (): void => {
    // 1 s + 1 s + 0.5 s at 4 fps: frames 0-3, 4-7 and 8-9.
    assert.deepEqual(planCaptionSidecar({ script: SCRIPT, sequence: cut([entry("shot:a"), entry("shot:b"), entry("shot:c")]), shots: SHOTS, fps: 4 }), {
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
    const sidecar = planCaptionSidecar({ script: SCRIPT, sequence: cut([entry("shot:a"), entry("shot:b"), entry("shot:a")]), shots: SHOTS, fps: 2 });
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
      sequence: cut([entry("shot:a"), entry("shot:b", { kind: "crossDissolve", duration: 0.4 })]),
      shots: SHOTS,
      fps: 4,
    });
    assert.equal(sidecar.frameCount, 6);
    assert.deepEqual(
      sidecar.entries.map(({ frameStart, frameEnd, beat }) => [frameStart, frameEnd, beat]),
      [
        [0, 4, "a"],
        [4, 6, "b"],
      ],
    );
  });

  test("refuses a rate that is not positive or that leaves the cut no frame", (): void => {
    assert.throws((): unknown => planCaptionSidecar({ script: SCRIPT, sequence: cut([entry("shot:a")]), shots: SHOTS, fps: 0 }), { message: "fps must be > 0, but was 0" });
    // 0.1 s at 4 fps rounds to zero frames.
    assert.throws((): unknown => planCaptionSidecar({ script: SCRIPT, sequence: cut([entry("shot:d")]), shots: [shot("shot:d", 0.1)], fps: 4 }), {
      message: "planCaptionSidecar requires at least one frame; fps 4 and duration 0.1 produced zero frames",
    });
  });
});
