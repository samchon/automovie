import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieInspectionRequest } from "@automovie/interface";
import { AutoMovieRenderInspectionRequest } from "@automovie/render";

import { writeInspectorInspection } from "./writeInspectorInspection";

test("uses the same identity for separately built equivalent inspections", (): void => {
  const empty: IAutoMovieInspectionRequest =
    AutoMovieRenderInspectionRequest.parseRequest(() => undefined);
  assert.equal(writeInspectorInspection({ inspection: empty }), "[]");
  assert.equal(
    writeInspectorInspection({ inspection: { ...empty, shade: "depth" } }),
    '[["shade","depth"]]',
  );
  assert.equal(
    writeInspectorInspection({ inspection: { ...empty, shade: "depth" } }),
    writeInspectorInspection({
      inspection: AutoMovieRenderInspectionRequest.parseRequest(
        (key: string): string | undefined =>
          key === "shade" ? "depth" : undefined,
      ),
    }),
  );
});
