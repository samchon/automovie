"use strict";

const fs = require("node:fs");
const path = require("node:path");

// The only content a CLAUDE.md may hold: an import of its sibling AGENTS.md.
const CLAUDE_IMPORT = "@AGENTS.md";

/**
 * Lists every directory that must carry its own agent instructions: the
 * repository root, each workspace package under `packages/`, `test/` and
 * `website/`. Paths are relative to the root and use `/`.
 */
function instructionDirectories(root) {
  const packages = fs
    .readdirSync(path.join(root, "packages"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        fs.existsSync(path.join(root, "packages", entry.name, "package.json")),
    )
    .map((entry) => `packages/${entry.name}`)
    .sort();
  return [".", ...packages, "test", "website"];
}

/**
 * Checks that each instruction directory has a non-empty `AGENTS.md` and a
 * `CLAUDE.md` whose only content is `@AGENTS.md`, with at most one final line
 * break. Returns one finding per defect; an empty list passes.
 */
function checkAgentInstructions(root) {
  const findings = [];
  for (const directory of instructionDirectories(root)) {
    const agents = path.join(root, directory, "AGENTS.md");
    if (!fs.existsSync(agents) || fs.readFileSync(agents, "utf8").trim() === "")
      findings.push({ rule: "missing-agents", directory });
    const claude = path.join(root, directory, "CLAUDE.md");
    if (!fs.existsSync(claude)) {
      findings.push({ rule: "missing-claude", directory });
      continue;
    }
    const text = fs.readFileSync(claude, "utf8").replace(/\r?\n$/, "");
    if (text !== CLAUDE_IMPORT)
      findings.push({ rule: "claude-content", directory });
  }
  return findings;
}

module.exports = { checkAgentInstructions, instructionDirectories };
