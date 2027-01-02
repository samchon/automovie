import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGalleryView } from "../../gallery/structures/IGalleryView";
import { galleryMountFailure, galleryResultNotice } from "./galleryFindings";

const warning = {
  domain: "compiler", kind: "parameter", severity: "warning", path: "cover",
  value: 0, expected: "positive", reason: "step adjusted", fix: "set a positive step",
} as unknown as IAutoMovieError;
const error = { ...warning, severity: "error", path: "leaf" } as unknown as IAutoMovieError;
const view = { name: "Book" } as IGalleryView;

test("a browser mount failure is not reported as a model finding", (): void => {
  assert.deepEqual(galleryMountFailure(new Error("WebGL unavailable")), {
    isShown: false,
    text: "WebGL unavailable",
  });
  assert.deepEqual(galleryMountFailure("no canvas"), {
    isShown: false,
    text: "no canvas",
  });
});

test("model findings keep whether the model is shown and their severity summary", (): void => {
  assert.equal(
    galleryResultNotice({ success: true, value: view } as IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>),
    null,
  );
  const warned = galleryResultNotice({
    success: true, value: view, warnings: [warning],
  } as IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>);
  assert.deepEqual(warned, {
    isShown: true,
    summary: "1 warning",
    text: `warning cover: ${warning.reason} ${warning.fix}`,
  });
  const failedShown = galleryResultNotice({
    success: false, value: view, errors: [error],
  } as IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>);
  assert.equal(failedShown?.isShown, true);
  assert.equal(failedShown?.summary, "1 error");
  assert.match(failedShown?.text ?? "", /^error leaf:/u);
  const failedHidden = galleryResultNotice({
    success: false, value: null, errors: [error],
  } as IAutoMovieResult<IGalleryView, IAutoMovieError, IGalleryView | null>);
  assert.equal(failedHidden?.isShown, false);
  assert.equal(failedHidden?.summary, "1 error");
});
