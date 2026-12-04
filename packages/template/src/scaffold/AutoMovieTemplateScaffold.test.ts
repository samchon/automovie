import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { AutoMovieTemplateScaffold } from "../index.ts";

describe("AutoMovieTemplateScaffold.assertProjectName", () => {
  test("trims a portable name and permits names that only start like a device", () => {
    assert.equal(AutoMovieTemplateScaffold.assertProjectName("  my-film  "), "my-film");
    assert.equal(AutoMovieTemplateScaffold.assertProjectName("console"), "console");
  });

  test("refuses empty names, paths, trailing dots and reserved devices", () => {
    assert.throws(
      () => AutoMovieTemplateScaffold.assertProjectName(""),
      /requires a project name/u,
    );
    for (const name of ["..", "film.", "a/b", "nul", "COM1.txt"])
      assert.throws(
        () => AutoMovieTemplateScaffold.assertProjectName(name),
        /must be one portable directory segment/u,
        name,
      );
  });
});
