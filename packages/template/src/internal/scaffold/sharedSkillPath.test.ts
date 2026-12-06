import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";

import { sharedSkillPath } from "./sharedSkillPath";

test("shared skill placeholders retain nesting and use a portable key", () => {
  assert.equal(
    sharedSkillPath(path.join(".agents", "skills", "$prompting")),
    "prompting",
  );
  assert.equal(
    sharedSkillPath(path.join(".agents", "skills", "development", "$repair.md")),
    "development/repair.md",
  );
  for (const fields of [
    ["archive", ".agents", "skills", "$prompting"],
    [".agents", "commands", "$prompting"],
    [".agents", "skills", "development", "repair.md"],
    [".agents", "skills", "$.."],
    [".agents", "skills", "$some skill"],
  ])
    assert.equal(sharedSkillPath(fields.join(path.sep)), null, fields.join("/"));
});
