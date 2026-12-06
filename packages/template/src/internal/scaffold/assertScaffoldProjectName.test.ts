import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { assertScaffoldProjectName } from "./assertScaffoldProjectName";

test("trims project names and allows ordinary prefixes of device names", () => {
  assert.equal(assertScaffoldProjectName("  my-film  "), "my-film");
  assert.equal(assertScaffoldProjectName("console"), "console");
  assert.equal(assertScaffoldProjectName("COM10.txt"), "COM10.txt");
});

test("distinguishes a missing project name from a nonportable segment", () => {
  assert.throws(
    () => assertScaffoldProjectName(" \t "),
    /requires a project name/u,
  );
  for (const name of [
    ".",
    "..",
    "film.",
    "a/b",
    "a\\b",
    "film\u001froll",
    "nul",
    "COM1.txt",
    "lpt9.notes",
  ])
    assert.throws(
      () => assertScaffoldProjectName(name),
      /must be one portable directory segment/u,
      name,
    );
});
