import type { IAutoMovieRecoveryCameraSceneInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import type { IRecoveryCameraViewSelection } from "./IRecoveryCameraViewSelection";
import { selectRecoveryCameraViews } from "./selectRecoveryCameraViews";

describe("selectRecoveryCameraViews", (): void => {
  test("keeps a view whose record is wrong and leaves out one without a pixel chart", (): void => {
    const input: IAutoMovieRecoveryCameraSceneInput = createRecoverySceneInput(1, 1);
    const [first, second, third, fourth, fifth] = input.views;
    input.objectId = "";
    second!.id = first!.id;
    second!.pixelProvenance = " ";
    second!.camera.uncertaintyPx = -1;
    third!.rgb8 = new Uint8Array(2);
    fifth!.camera.focalPx[1] = 0;
    const selection: IRecoveryCameraViewSelection = selectRecoveryCameraViews(input);
    assert.deepEqual(selection.order, [0, 1, 3]);
    assert.deepEqual([...selection.unusable.keys()], [2, 4]);
    assert.deepEqual(selection.findings.map(({ path }) => path), [
      "$input.objectId",
      "$input.views[1].id",
      "$input.views[1].pixelProvenance",
      "$input.views[1].camera.uncertaintyPx",
      "$input.views[2].rgb8",
      "$input.views[4].camera.focalPx",
    ]);
    const stated = selection.named[1]!;
    assert.deepEqual(
      [selection.objectId, stated.id, stated.pixelProvenance, stated.camera.uncertaintyPx],
      ["unnamed-object", "view-1", "unstated", null],
    );
    // The views of the caller stay as they are.
    assert.deepEqual([second!.id, second!.camera.uncertaintyPx], [first!.id, -1]);
    assert.equal(selection.named[3]!.id, fourth!.id);
  });

  test("finds nothing in a clean scene", (): void => {
    const input: IAutoMovieRecoveryCameraSceneInput = createRecoverySceneInput(1, 1);
    const selection: IRecoveryCameraViewSelection = selectRecoveryCameraViews(input);
    assert.deepEqual([selection.findings, selection.order], [[], [0, 1, 2, 3, 4]]);
    assert.deepEqual(selection.named, input.views);
  });
});
