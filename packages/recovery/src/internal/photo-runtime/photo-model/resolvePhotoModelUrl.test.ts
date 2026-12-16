import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { photoModelRoot } from "./photoModelRoot";
import { resolvePhotoModelUrl } from "./resolvePhotoModelUrl";

const WORKER: string = "https://automovie.dev/_next/static/worker.js";

describe("resolvePhotoModelUrl", () => {
  it("resolves a root on the page's origin", () => {
    assert.equal(
      resolvePhotoModelUrl("/models/photo/", "face/model.json", WORKER)?.href,
      "https://automovie.dev/models/photo/face/model.json",
    );
  });

  it("resolves relative worker and graph paths against the same document", () => {
    const root = photoModelRoot("assets/photo/", "https://example.org/demo/");
    const worker = root + "/PhotoDetectorWorker.js";
    assert.equal(worker, "https://example.org/demo/assets/photo/PhotoDetectorWorker.js");
    assert.equal(
      resolvePhotoModelUrl(root, "face/model.json", worker)?.href,
      "https://example.org/demo/assets/photo/face/model.json",
    );
  });

  it("refuses a root on another origin", () => {
    for (const models of [
      "https://tfhub.dev/models",
      "//kaggle.com/models",
      "http://automovie.dev/models",
    ])
      assert.equal(resolvePhotoModelUrl(models, "model.json", WORKER), null);
  });
});
