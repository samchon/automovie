import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

/**
 * A production can follow each installed authoring guide into its skills.
 *
 * Every installed package that ships a start page is read. Links from it reach
 * every page the package ships, and every link leads to a shipped page.
 */
export function test_sdk_authoring_guides(): void {
  const load: NodeJS.Require = createRequire(path.resolve("package.json"));
  const production: IManifest = readManifest(process.cwd());
  let guided: number = 0;
  for (
    const name of
    Object.keys({
      ...production.dependencies,
      ...production.devDependencies,
    })
  ) {
    const folder: string = path.resolve("node_modules", name);
    if (!existsSync(folder) || !readManifest(folder).files?.includes(START))
      continue;
    guided++;
    const reached: Set<string> = new Set([START]);
    for (const page of reached) {
      const file: string = load.resolve(`${name}/${page}`);
      const guide: string = readFileSync(file, "utf8");
      if (page.endsWith("/SKILL.md")) assert.match(guide, /^name: /mu, file);
      for (const [, link] of guide.matchAll(
        /\]\(([^)#]+\.md)(?:#[^)]*)?\)/gu,
      )) {
        if (link === undefined || /^https?:\/\//u.test(link)) continue;
        const target: string = path.posix.join(path.posix.dirname(page), link);
        assert.ok(
          existsSync(path.join(folder, target)),
          `${file} -> ${link} leads to no shipped page`,
        );
        assert.ok(
          target.startsWith(`${SKILLS}/`),
          `${file} -> ${link} leaves ${SKILLS}`,
        );
        reached.add(target);
      }
    }
    const shipped: string[] = readdirSync(path.join(folder, SKILLS), { recursive: true, encoding: "utf8" })
      .filter((page: string): boolean => page.endsWith(".md"))
      .map((page: string): string => path.posix.join(SKILLS, page.replaceAll("\\", "/")));
    assert.deepEqual(
      shipped.filter((page: string): boolean => !reached.has(page)),
      [],
      `${name} ships pages that no link from ${START} reaches`,
    );
  }
  assert.ok(guided > 0, `No installed package ships ${START}`);
}

/** The manifest fields that name a package's dependencies and shipped files. */
interface IManifest {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  files?: string[];
}

/** The page where a reader of an installed package starts. */
const START: string = "AGENTS.md";

/** The folder that holds every page the start leads to. */
const SKILLS: string = ".agents/skills";

function readManifest(folder: string): IManifest {
  return JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8"));
}
