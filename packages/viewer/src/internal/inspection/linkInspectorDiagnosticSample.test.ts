import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IInspectorDiagnosticSample } from "./IInspectorDiagnosticSample";
import { linkInspectorDiagnosticSample } from "./linkInspectorDiagnosticSample";

describe("linkInspectorDiagnosticSample", (): void => {
  const paused: IInspectorDiagnosticSample = {
    scope: "film",
    time: { filmTime: 1, outputFrame: 30 },
    playing: false,
    jump: 0,
  };
  const playing: IInspectorDiagnosticSample = {
    ...paused,
    playing: true,
    jump: 2,
  };

  test("links nothing without a previous sample of the scope earlier in time", (): void => {
    const next = { filmTime: 1.1, outputFrame: 31 };
    const still = { playing: false, jump: 0 };
    assert.equal(linkInspectorDiagnosticSample(undefined, "film", next, still), undefined);
    assert.equal(linkInspectorDiagnosticSample(paused, "shot", next, still), undefined);
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", { filmTime: 1, outputFrame: 31 }, still),
      undefined,
    );
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", { filmTime: 0.9, outputFrame: 31 }, still),
      undefined,
    );
  });

  test("links uninterrupted playback by the same jump", (): void => {
    const later = { filmTime: 1.5 };
    assert.equal(
      linkInspectorDiagnosticSample(playing, "film", later, { playing: true, jump: 2 }),
      "playback",
    );
    assert.equal(
      linkInspectorDiagnosticSample(playing, "film", later, { playing: true, jump: 3 }),
      undefined,
    );
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", later, { playing: true, jump: 0 }),
      undefined,
    );
  });

  test("links paused samples only by the next output frame", (): void => {
    const still = { playing: false, jump: 0 };
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", { filmTime: 1.03, outputFrame: 31 }, still),
      "frames",
    );
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", { filmTime: 1.07, outputFrame: 32 }, still),
      undefined,
    );
    assert.equal(
      linkInspectorDiagnosticSample(
        { ...paused, time: { filmTime: 1 } },
        "film",
        { filmTime: 1.03, outputFrame: 31 },
        still,
      ),
      undefined,
    );
    assert.equal(
      linkInspectorDiagnosticSample(paused, "film", { filmTime: 1.03 }, still),
      undefined,
    );
  });

  test("breaks frame and playback links across shot cuts and shot-clock shifts", (): void => {
    const still = { playing: false, jump: 0 };
    const playingShot: IInspectorDiagnosticSample = {
      scope: "film",
      time: { filmTime: 1, outputFrame: 30, shot: { path: "shotA", time: 0.5 } },
      playing: true,
      jump: 1,
    };
    const pausedShot: IInspectorDiagnosticSample = {
      ...playingShot,
      playing: false,
      jump: 0,
    };
    // Same shot and same shot-local zero (filmTime - shot.time = 0.5): links.
    assert.equal(
      linkInspectorDiagnosticSample(
        pausedShot,
        "film",
        { filmTime: 31 / 30, outputFrame: 31, shot: { path: "shotA", time: 0.5 + 1 / 30 } },
        still,
      ),
      "frames",
    );
    // Cut to another shot on the very next output frame: must NOT link.
    assert.equal(
      linkInspectorDiagnosticSample(
        pausedShot,
        "film",
        { filmTime: 31 / 30, outputFrame: 31, shot: { path: "shotB", time: 0 } },
        still,
      ),
      undefined,
    );
    // Re-entry of the same shot at a shifted trim offset: must NOT link.
    assert.equal(
      linkInspectorDiagnosticSample(
        pausedShot,
        "film",
        { filmTime: 31 / 30, outputFrame: 31, shot: { path: "shotA", time: 4 } },
        still,
      ),
      undefined,
    );
    // Playback crossing a shot cut with unchanged jump: must NOT link.
    assert.equal(
      linkInspectorDiagnosticSample(
        playingShot,
        "film",
        { filmTime: 1.5, shot: { path: "shotB", time: 0.25 } },
        { playing: true, jump: 1 },
      ),
      undefined,
    );
  });
});
