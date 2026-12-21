import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const REQUIRED_SKILLS: Readonly<Record<string, readonly string[]>> = {
  "@automovie/motions": [
    ".agents/skills/action-design/SKILL.md",
    ".agents/skills/contracts/SKILL.md",
    ".agents/skills/verification/SKILL.md",
  ],
  "@automovie/archetypes": [
    ".agents/skills/construction/SKILL.md",
    ".agents/skills/contracts/SKILL.md",
    ".agents/skills/environments/SKILL.md",
    ".agents/skills/garments/SKILL.md",
    ".agents/skills/verification/SKILL.md",
  ],
};

/** A production can follow each installed authoring guide into its skills. */
export function test_sdk_authoring_guides(): void {
  const load: NodeJS.Require = createRequire(path.resolve("package.json"));
  for (const [name, required] of Object.entries(REQUIRED_SKILLS)) {
    const entry: string = load.resolve(`${name}/AGENTS.md`);
    const pages = new Set<string>(["AGENTS.md"]);
    for (const page of pages) {
      const file: string = page === "AGENTS.md"
        ? entry
        : load.resolve(`${name}/${page}`);
      assert.equal(file, path.resolve(path.dirname(entry), page));
      const guide: string = readFileSync(file, "utf8");
      if (page.endsWith("/SKILL.md")) assert.match(guide, /^name: /mu);
      for (const [, link] of guide.matchAll(
        /\]\(([^)#]+\.md)(?:#[^)]*)?\)/gu,
      )) {
        if (!link || /^https?:\/\//u.test(link)) continue;
        const target: string = path.posix.join(path.posix.dirname(page), link);
        assert.ok(target.startsWith(".agents/skills/"), `${file} -> ${link}`);
        pages.add(target);
      }
    }
    for (const skill of required)
      assert.ok(pages.has(skill), `${entry} missing ${skill}`);
  }
}
