import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { encodeCaptureRecordJson } from "./encodeCaptureRecordJson";

describe("encodeCaptureRecordJson", (): void => {
  test("matches compact JSON.stringify across nested objects, arrays, escapes and special values", (): void => {
    const sample = {
      state: "complete",
      revision: 'abc"\\/\n\t\u0007',
      omitted: undefined,
      zero: -0,
      nonFinite: [Infinity, -Infinity, NaN, undefined, null, true, false, 42.5],
      nested: {
        emptyArray: [],
        emptyObject: {},
        custom: { toJSON: (): { ok: boolean } => ({ ok: true }) },
      },
      diagnostics: {
        episodes: [],
        coverage: [
          {
            scope: '["film","film"]',
            first: { filmTime: 0, outputFrame: 0 },
            last: { filmTime: 0, outputFrame: 0 },
            samples: 1,
            sampledShotClock: true,
            coverage: { check: "collision", key: '["film","layer"]', required: false, success: true },
          },
        ],
        observedOutputFrames: 1,
        hasBlockingFinding: false,
        unresolvedRequiredCoverage: false,
      },
    };
    const decoded: string = new TextDecoder().decode(encodeCaptureRecordJson(sample));
    assert.equal(decoded, JSON.stringify(sample));
    assert.deepEqual(JSON.parse(decoded), JSON.parse(JSON.stringify(sample)));
  });
});
