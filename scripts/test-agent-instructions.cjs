"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");

const {
  checkAgentInstructions,
  instructionDirectories,
} = require("./check-agent-instructions.cjs");

test("Every package, the test program and the website carry agent instructions", () => {
  const root = path.join(__dirname, "..");
  const directories = instructionDirectories(root);
  for (const expected of [".", "packages/engine", "packages/motions", "test", "website"])
    assert.ok(directories.includes(expected), expected);
  assert.deepEqual(checkAgentInstructions(root), []);
});

test("The check reports a missing AGENTS.md and a CLAUDE.md that is absent or holds more", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-agent-instructions-"));
  try {
    function write(file, text) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
    }
    for (const directory of [".", "test", "website"]) {
      write(path.join(directory, "AGENTS.md"), "# Instructions\n");
      write(path.join(directory, "CLAUDE.md"), "@AGENTS.md\n");
    }
    write("packages/good/package.json", "{}");
    write("packages/good/AGENTS.md", "# Good\n");
    write("packages/good/CLAUDE.md", "@AGENTS.md\r\n");
    write("packages/bare/package.json", "{}");
    write("packages/extra/package.json", "{}");
    write("packages/extra/AGENTS.md", "\n");
    write("packages/extra/CLAUDE.md", "@AGENTS.md\nMore rules.\n");
    write("packages/notes/README.md", "Not a workspace package.\n");

    assert.deepEqual(checkAgentInstructions(root), [
      { rule: "missing-agents", directory: "packages/bare" },
      { rule: "missing-claude", directory: "packages/bare" },
      { rule: "missing-agents", directory: "packages/extra" },
      { rule: "claude-content", directory: "packages/extra" },
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
