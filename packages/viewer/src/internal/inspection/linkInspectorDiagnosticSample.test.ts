import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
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
});
