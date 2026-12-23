import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCapturePlanRequest } from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderInspectionPath,
} from "@automovie/render";

import type { IAutoMovieViewerInspectorState } from "../../inspector/IAutoMovieViewerInspectorState";
import { createCaptureRequest } from "../test/viewer/createCaptureRequest";
import { readInspectorAddress } from "./readInspectorAddress";
import { reduceInspectorState } from "./reduceInspectorState";
import { switchInspectorPath } from "./switchInspectorPath";

describe("switchInspectorPath", (): void => {
  const field = "inspection.hide" as const;

  function hide(
    request: IAutoMovieCapturePlanRequest,
    path: string,
    on: boolean,
    alone: boolean = false,
  ): IAutoMovieCapturePlanRequest {
    const state: IAutoMovieViewerInspectorState = reduceInspectorState(
      { request, error: null },
      {
        type: "edit",
        edits: switchInspectorPath({
          ...{ field, path, on, alone },
          patterns: request.inspection.hide,
        }),
      },
    );
    assert.equal(state.error, null);
    return state.request;
  }

  test("hides exactly the named object, whatever its name, and survives the address", (): void => {
    const empty: IAutoMovieCapturePlanRequest = createCaptureRequest();
    const names: string[] = [
      ...["bolt, left", "a=b", "x;y", "50%", "wheel*2", "n:1@2"],
      ...["!", "", "stage/hero"],
    ];
    for (const path of names) {
      const hidden: IAutoMovieCapturePlanRequest = hide(empty, path, true);
      const [pattern]: string[] = hidden.inspection.hide;
      assert.equal(hidden.inspection.hide.length, 1);
      for (const other of [...names, "bolt", "wheel12", "other/stage/hero"])
        assert.equal(
          AutoMovieRenderInspectionPath.matches(other, pattern!),
          other === path,
          `${pattern} on ${other}`,
        );
      assert.deepEqual(
        readInspectorAddress(
          AutoMovieRenderCapture.formatPlanAddress(hidden),
        ),
        hidden,
      );
      assert.deepEqual(hide(hidden, path, false), empty);
    }
  });

  test("leaves what is beneath the path when it is meant alone", (): void => {
    const [pattern]: string[] = hide(createCaptureRequest(), "car", true, true)
      .inspection.hide;
    assert.equal(AutoMovieRenderInspectionPath.matches("car", pattern!), true);
    assert.equal(
      AutoMovieRenderInspectionPath.matches("car/wheel", pattern!),
      false,
    );
  });

  test("takes back an earlier spelling of the path but no pattern that only matches it", (): void => {
    const request: IAutoMovieCapturePlanRequest = createCaptureRequest(
      {},
      { hide: ["hero/**", "hero", "!hero", "*"] },
    );
    assert.deepEqual(hide(request, "hero", false).inspection.hide, ["hero", "*"]);
  });
});
