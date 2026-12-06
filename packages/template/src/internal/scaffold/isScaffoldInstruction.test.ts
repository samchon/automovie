import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isScaffoldInstruction } from "./isScaffoldInstruction";

test("recognizes only AutoMovie-owned root-relative installation paths", () => {
  assert.equal(isScaffoldInstruction("AGENTS.md"), true);
  assert.equal(isScaffoldInstruction(".agents/skills/project/SKILL.md"), true);

  for (const projectPath of [
    "agents.md",
    "docs/AGENTS.md",
    ".agents",
    ".agents-backup/skills/project/SKILL.md",
    "src/.agents/notes.md",
    "package.json",
  ])
    assert.equal(isScaffoldInstruction(projectPath), false, projectPath);
});
