import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
