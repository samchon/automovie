import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieViewerInspector } from "../../inspector/AutoMovieViewerInspector";
import { locateInspectorFinding } from "./locateInspectorFinding";

test("chooses the closest drawn paths once in finding order", (): void => {
  const observation: IAutoMovieInspectionDiagnostics.IObservation = {
    time: { filmTime: 2.25, outputFrame: 54 },
    finding: {
      check: "collision",
      key: "k",
      code: "penetration",
      paths: [
        "hero", "rope/segment/4", "guards/slot/2", "crowd#17", "hero",
        "rig/hand.L.children[0].matrixWorld", "missing/end",
      ],
      category: "error",
      confidence: "confirmed",
      message: "Overlap.",
      witness: {},
    },
  };
  const paths: string[] = ["hero", "rope", "guards", "crowd", "rig", "rig/hand.L"];
  assert.deepEqual(locateInspectorFinding({ observation, paths }), {
    type: "locate",
    seconds: 2.25,
    label: ["hero", "rope", "guards", "crowd", "rig/hand.L"],
  });
  assert.deepEqual(locateInspectorFinding({ observation, paths: [] }), {
    type: "locate",
    seconds: 2.25,
    label: [],
  });
});

test("does not match partial siblings or a delimiter without a drawn ancestor", () => {
  const paths = ["stage/rig.L", "stage/rig.R", "crowd", "stage"];
  const observation: IAutoMovieInspectionDiagnostics.IObservation = {
    time: { filmTime: 0, outputFrame: 0 },
    finding: {
      check: "collision",
      key: "bounds",
      code: "penetration",
      paths: ["stage/rig.L#4.matrixWorld", "crowded/slot/2", "/anonymous", "stage/rig.La"],
      category: "error",
      confidence: "confirmed",
      message: "Overlap.",
      witness: {},
    },
  };
  const located = locateInspectorFinding({ observation, paths });
  assert.deepEqual(located, {
    type: "locate",
    seconds: 0,
    label: ["stage/rig.L", "stage"],
  });
  located.label.push("extra");
  assert.deepEqual(paths, ["stage/rig.L", "stage/rig.R", "crowd", "stage"]);
  assert.deepEqual(locateInspectorFinding({ observation, paths }).label, ["stage/rig.L", "stage"]);
});

void test("turns a playing range into one witness frame without changing the previous request", () => {
  const playing = AutoMovieViewerInspector.createState("?from=0&to=3&rate=24&label=stage");
  const action = locateInspectorFinding({
    observation: {
      time: { filmTime: 1.75, outputFrame: 42 },
      finding: {
        check: "collision",
        key: "near-edge",
        code: "penetration",
        paths: ["rope/segment/8", "absent/edge", "rope/segment/9"],
        category: "error",
        confidence: "confirmed",
        message: "Overlap.",
        witness: {},
      },
    },
    paths: ["stage", "rope"],
  });
  const located = AutoMovieViewerInspector.reduceState(playing, action);
  assert.equal(located.error, null);
  assert.deepEqual(located.request.sampling, { kind: "at", seconds: [1.75] });
  assert.deepEqual(located.request.inspection.label, ["rope"]);
  assert.deepEqual(playing.request.inspection.label, ["stage"]);
});
