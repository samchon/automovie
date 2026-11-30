"use strict";

const fs = require("node:fs");
const path = require("node:path");

/**
 * Lists directories that carry their own agent instructions. The scaffold's
 * instruction layer supplies the file for generated projects. Paths are
 * relative to the repository root and use `/`.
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
  return [
    ".",
    ...packages,
    "packages/template/scaffold/instructions",
    "test",
    "website",
  ];
}

/**
 * Requires a non-empty `AGENTS.md` as the sole agent instruction entry in each
 * directory. Returns one finding per defect.
 */
function checkAgentInstructions(root) {
  const findings = [];
  for (const directory of instructionDirectories(root)) {
    const agents = path.join(root, directory, "AGENTS.md");
    if (!fs.existsSync(agents) || fs.readFileSync(agents, "utf8").trim() === "")
      findings.push({ rule: "missing-agents", directory });
    if (fs.existsSync(path.join(root, directory, "CLAUDE.md")))
      findings.push({ rule: "legacy-claude", directory });
  }
  return findings;
}

module.exports = { checkAgentInstructions, instructionDirectories };
