import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeInspectorFinding } from "./describeInspectorFinding";
import { describeInspectorTime } from "./describeInspectorTime";

describe("describeInspectorTime", (): void => {
  test("tells neighboring frames of a fast film apart", (): void => {
    assert.equal(describeInspectorTime({ filmTime: 1 / 240 }, 240), "0.004 s");
    assert.equal(describeInspectorTime({ filmTime: 2 / 240 }, 240), "0.008 s");
    assert.equal(
      describeInspectorTime({ filmTime: 1 / 24, outputFrame: 1 }, 24),
      "0.04 s (frame 1)",
    );
    assert.equal(describeInspectorTime({ filmTime: 1.23456 }, null), "1.235 s");
  });

  test("prints a measurement to what its check resolves", (): void => {
    assert.equal(
      describeInspectorFinding(
        {
          time: { filmTime: 1, outputFrame: 24 },
          finding: {
            check: "gap",
            key: "piston",
            code: "gap",
            paths: ["engine/piston", "engine/cylinder"],
            category: "error",
            confidence: "confirmed",
            message: "The gap is too wide.",
            witness: {
              measurements: [
                { name: "gap", value: 0.30000000000000004, unit: "m" },
                { name: "play", value: 0.00012345, unit: "m", resolution: 1e-6 },
                { name: "stamp", value: "1/90000", unit: "s" },
              ],
            },
          },
        },
        24,
      ),
      "1 s (frame 24) · The gap is too wide. · engine/piston / engine/cylinder · gap 0.3 m · play 0.123 mm · stamp 1/90000 s",
    );
  });
});
