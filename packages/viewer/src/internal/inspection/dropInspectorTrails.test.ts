import assert from "node:assert/strict";
import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import { describe, test } from "vitest";

import { dropInspectorTrails } from "./dropInspectorTrails";
import { readInspectorAddress } from "./readInspectorAddress";

describe("dropInspectorTrails", (): void => {
  test("keeps every other setting and the patterns that still name a kind", (): void => {
    const request: IAutoMovieCapturePlanRequest = readInspectorAddress(
      "at=1&hide=case&trail=tooth&marks=trail,trail/now,contact,edge",
    );
    const kept: IAutoMovieCapturePlanRequest = dropInspectorTrails({
      request,
      marks: [],
      markKinds: ["contact"],
    });
    assert.deepEqual(kept.inspection.trail, []);
    assert.deepEqual(kept.inspection.marks, ["contact", "edge"]);
    assert.deepEqual(kept.inspection.hide, ["case"]);
    assert.deepEqual(kept.sampling, request.sampling);
    assert.deepEqual(request.inspection.trail, ["tooth"]);
  });
});
