import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieViewerInspector, AutoMovieViewerInspectorPlayhead } from "../../index";
import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import { createPageRecording } from "../test/viewer/createPageRecording";
import { readInspectorAddress } from "./readInspectorAddress";

test("shares selected marks across passes and recovers without all marks after trail refusal", async (): Promise<void> => {
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const report = Object.assign(new InspectorMountRecording.Report(), {
    diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => { packets.push(packet); },
  });
  const { host, clock, placed } = createPageRecording();
  const original = new InspectorMountRecording.Instance(4, new InspectorMountRecording.Subject(4));
  const reads: string[] = [];
  const observed: number[] = [];
  const fault = (reason: string): IAutoMovieConstraintError => ({
    domain: "constraint", path: "$.marks", value: 0, severity: "warning", kind: "missing",
    expected: "A measured contact.", reason, fix: "Record both surfaces.",
  });
  const instance: IAutoMovieRenderDrawScene = {
    ...original,
    seek: (seconds) => original.seek(seconds),
    dispose: () => original.dispose(),
    markKinds: ["contact", "force"],
    marks: (seconds) => {
      reads.push("all");
      return original.marks(seconds);
    },
    prepareMarks: (asks, tell) => {
      const kind = asks("force") ? "force" : asks("contact") ? "contact" : "discovery";
      if (asks("contact")) tell?.([fault("binding")]);
      return (seconds) => {
        reads.push(kind);
        if (asks("contact") && seconds === 1) {
          tell?.([fault("first")]);
          tell?.([fault("second")]);
        }
        return original.marks(seconds).filter((mark) => mark.kind !== "contact" || asks("contact"));
      };
    },
    motionTrails: { continuity: () => { throw new Error("Trail unavailable"); } },
    inspectPlaced: ({ time }) => {
      observed.push(time.filmTime);
      return { scope: "viewer", time, findings: [], coverage: [] };
    },
  };
  const mounted = AutoMovieViewerInspector.mountScene({
    name: "recorded", subject: { create: async () => instance },
    request: readInspectorAddress("marks=contact,trail&trail=hero&at=1&passes=clay,depth&views=front;left"),
    playhead: new AutoMovieViewerInspectorPlayhead(), host, report,
  });
  try {
    for (const now of [0, 16, 32, 48, 64]) await clock.run(now);
    const first = [...reads];
    mounted.apply(readInspectorAddress("at=2&passes=clay,depth&views=front;left"));
    await clock.run(80);
    await clock.run(96);
    assert.deepEqual(report.errors, []);
    assert.equal(placed.length, 12);
    assert.deepEqual(report.refusals.map(([request]) => request.inspection.marks), [["contact"]]);
    assert.deepEqual(observed, [1, 1, 2]);
    assert.deepEqual(packets.map(({ findings }) => findings.map(({ message }) => message)), [
      ["binding", "first", "second"], ["binding", "first", "second"], [],
    ]);
    assert.deepEqual(first, ["discovery", "contact", "contact"]);
    assert.deepEqual(reads, first);
    assert.ok(report.facts[0]?.paths.includes("hero/axis"));
  } finally {
    mounted.dispose();
  }
});
