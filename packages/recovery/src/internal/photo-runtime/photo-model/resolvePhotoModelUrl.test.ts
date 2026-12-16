import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { photoRuntimeUrl } from "./photoRuntimeUrl";
import { resolvePhotoModelUrl } from "./resolvePhotoModelUrl";

const PAGE: string = "https://automovie.dev/demo/";

describe("resolvePhotoModelUrl", () => {
  it("resolves a root on the page's origin", () => {
    assert.equal(
      resolvePhotoModelUrl("/models/photo/", "face/model.json", PAGE)?.href,
      "https://automovie.dev/models/photo/face/model.json",
    );
  });

  it("resolves relative modules and graphs against the same document", () => {
    const module: URL = photoRuntimeUrl("assets/photo/", "PhotoWorker.js", PAGE);
    assert.equal(module.href, "https://automovie.dev/demo/assets/photo/PhotoWorker.js");
    assert.equal(
      resolvePhotoModelUrl(new URL(".", module).href, "face/model.json", PAGE)?.href,
      "https://automovie.dev/demo/assets/photo/face/model.json",
    );
  });

  it("refuses a root on another origin", () => {
    for (const models of [
      "https://tfhub.dev/models",
      "//kaggle.com/models",
      "http://automovie.dev/models",
    ]) {
      assert.equal(resolvePhotoModelUrl(models, "model.json", PAGE), null);
      assert.throws(() => photoRuntimeUrl(models, "PhotoWorker.js", PAGE));
    }
    assert.throws(() => photoRuntimeUrl("assets", "PhotoHairWorker-v1.js", PAGE, "https://example.org/"));
  });

  it("requires an HTTP directory for executable assets", () => {
    for (const models of ["blob:https://automovie.dev/id", "/file?query", "/file#fragment"])
      assert.throws(() => photoRuntimeUrl(models, "PhotoHairWorker-v1.js", PAGE));
  });
});
