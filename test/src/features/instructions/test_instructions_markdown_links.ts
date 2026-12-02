import { AutoMovieTemplateScaffold } from "@automovie/template";
import { TestValidator } from "@nestia/e2e";
import { slug } from "github-slugger";
import type { Nodes, Root } from "mdast";
import { fromMarkdown } from "mdast-util-from-markdown";
import { toString as markdownText } from "mdast-util-to-string";
import { type SpawnSyncReturns, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { repositoryRoot } from "../internal/repositoryRoot";

/** A tree of instruction files, with `/`-separated paths from its root. */
interface ITree {
  /** The Markdown pages whose links are checked. */
  pages: string[];

  /** A file's text, or `undefined` when the tree holds no such file. */
  read(file: string): string | undefined;

  /** Whether the tree holds this file or folder. */
  exists(target: string): boolean;
}

/** A link that does not reach its file or heading. */
interface IBroken {
  /** The page holding the link. */
  page: string;

  /** The link's line in that page, from 1. */
  line: number;

  /** The link's destination as written. */
  url: string;

  /** What the destination lacks. */
  reason: "missing file" | "missing heading" | "outside the tree";
}

/**
 * Every relative Markdown link in the agents' instructions reaches a file, and
 * every heading anchor reaches a heading: in the repository's skills, package
 * docs, `AGENTS.md` and `README.md` files, and in the instruction tree a new
 * production receives.
 *
 * A link is read as `remark-validate-links` reads it: a URL with a scheme is
 * external, a query is dropped, an image's `#` is no anchor, and the rest
 * resolves from the page's folder. A heading's anchor is GitHub's,
 * `github-slugger` over the heading's text, numbered on repeats.
 *
 * Scenarios:
 *
 * 1. A hand-written tree reports exactly its link to a missing file, its anchor
 *    to a missing heading and its link out of the tree, and none of its
 *    repeated-heading, inline-code heading, query, image, external, code-span
 *    or fenced links, so the check cannot pass by reading nothing.
 * 2. The tracked `.agents/skills` and `packages/<name>/docs` pages and every
 *    tracked `AGENTS.md` and `README.md` outside the scaffold sources and
 *    `website/` hold no broken link.
 * 3. The files `AutoMovieTemplateScaffold.create` returns for a production,
 *    and for a workspace with one member production at `movies/shorts/`, hold
 *    no broken link. Every installed skill page is reachable from `AGENTS.md`
 *    and no chain of links leads back to a page already on it.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the link and anchor rules, the repository and installed trees, and the cases that distinguish their behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Visits the tracked and installed pages. The fixtures expose broken links, an unindexed skill and a cycle. Both installed file maps must pass.
 * @evidence contracts/development/testing.md#independent-expectations The fixtures declare their exact broken links, cycle and unreachable skill independently of traversal. Installed links resolve only against the files returned by the scaffold.
 */
export function test_instructions_markdown_links(): void {
  // 1. The check itself, on a tree whose broken links are known.
  const fixture: Record<string, string> = {
    "guide/a.md": [
      "# Guide",
      "## Same",
      "## Same",
      "[ok](b.md#two-words) [self](#same-1) [query](b.md?raw=1#two-words)",
      "![image](pic.png#meta) [web](https://example.com/c.md#x)",
      "[gone](c.md) [heading](b.md#absent) [up](../../outside.md)",
      "`[code](nowhere.md)`",
      "",
      "```md",
      "[fenced](nowhere.md)",
      "```",
      "",
    ].join("\n"),
    "guide/b.md": "# Two `Words`\n",
    "guide/pic.png": "",
  };
  TestValidator.equals(
    "broken links of the hand-written tree",
    broken(mapTree(fixture)).map(
      (link: IBroken): string => `${link.line} ${link.url} ${link.reason}`,
    ),
    [
      "6 c.md missing file",
      "6 b.md#absent missing heading",
      "6 ../../outside.md outside the tree",
    ],
  );
  TestValidator.equals(
    "broken navigation",
    instructionNavigation({
      "AGENTS.md": "[A][start]\n\n[start]: .agents/skills/a.md\n[unused]: .agents/skills/c.md\n",
      ".agents/skills/a.md": "[B](b.md)\n",
      ".agents/skills/b.md": "[A](a.md)\n",
      ".agents/skills/c.md": "# Unindexed\n",
    }),
    [
      "Cycle: .agents/skills/a.md -> .agents/skills/b.md -> .agents/skills/a.md",
      "Unreachable from AGENTS.md: .agents/skills/c.md",
    ],
  );

  // 2. The repository's skills and AGENTS.md files.
  expectNone(
    "broken links in the repository's instructions",
    broken(repositoryTree()),
  );

  // 3. The installed trees.
  TestValidator.equals(
    "navigation in a production",
    instructionNavigation(
      AutoMovieTemplateScaffold.create({ kind: "production", name: "links" }),
    ),
    [],
  );
  const workspace: Record<string, string> = {
    ...AutoMovieTemplateScaffold.create({ kind: "workspace", name: "links" }),
  };
  for (const [file, text] of Object.entries(
    AutoMovieTemplateScaffold.create({
      kind: "workspace-production",
      name: "member",
    }),
  ))
    workspace[`movies/shorts/member/${file}`] = text;
  TestValidator.equals(
    "navigation in a workspace and its member",
    instructionNavigation(workspace),
    [],
  );
}

/** Report broken links, cycles and unindexed pages in one installed tree. */
function instructionNavigation(files: Record<string, string>): string[] {
  const tree: ITree = mapTree(files);
  const graph: Map<string, Set<string>> = new Map(
    tree.pages
      .filter(
        (page: string): boolean =>
          page === "AGENTS.md" || page.startsWith(".agents/skills/"),
      )
      .map((page: string): [string, Set<string>] => [page, new Set()]),
  );
  return [
    ...broken(tree, graph).map(
      (link: IBroken): string =>
        `${link.page}:${link.line} ${link.url} (${link.reason})`,
    ),
    ...navigationDefects(graph),
  ];
}

/** Trace instruction links in order and report cycles and unreachable pages. */
function navigationDefects(
  graph: ReadonlyMap<string, ReadonlySet<string>>,
): string[] {
  const seen: Set<string> = new Set();
  const active: string[] = [];
  const defects: string[] = [];
  function walk(page: string): void {
    const cycle: number = active.indexOf(page);
    if (cycle !== -1) {
      defects.push(`Cycle: ${[...active.slice(cycle), page].join(" -> ")}`);
      return;
    }
    if (seen.has(page)) return;
    seen.add(page);
    active.push(page);
    for (const target of graph.get(page) ?? []) walk(target);
    active.pop();
  }
  if (graph.has("AGENTS.md")) walk("AGENTS.md");
  else defects.push("Missing AGENTS.md");
  for (const page of graph.keys())
    if (!seen.has(page)) defects.push(`Unreachable from AGENTS.md: ${page}`);
  return defects;
}

/** Fail with every broken link named, one per line. */
function expectNone(title: string, found: IBroken[]): void {
  if (found.length !== 0)
    throw new Error(
      [
        `${title}:`,
        ...found.map(
          (link: IBroken): string =>
            `  ${link.page}:${link.line} ${link.url} (${link.reason})`,
        ),
      ].join("\n"),
    );
}

/**
 * The repository's tracked skill and package docs pages, `AGENTS.md` and
 * `README.md` files. The scaffold's sources are checked after installation,
 * where their placeholders resolve. Links under `website/` follow site routes.
 */
function repositoryTree(): ITree {
  const root: string = repositoryRoot();
  const listed: SpawnSyncReturns<string> = spawnSync(
    "git",
    [
      "ls-files",
      "-z",
      "--",
      ":(glob).agents/skills/**/*.md",
      ":(glob)packages/*/docs/**/*.md",
      ":(glob)**/AGENTS.md",
      ":(glob)**/README.md",
      ":(exclude)packages/template/scaffold",
      ":(exclude)website",
    ],
    { cwd: root, encoding: "utf8" },
  );
  if (listed.error !== undefined)
    throw new Error(`git ls-files failed: ${listed.error.message}`, {
      cause: listed.error,
    });
  if (listed.status !== 0)
    throw new Error(`git ls-files failed: ${listed.stderr}`);
  const isFile = (file: string): boolean =>
    fs
      .statSync(path.join(root, file), { throwIfNoEntry: false })
      ?.isFile() === true;
  return {
    pages: listed.stdout.split("\0").filter(isFile),
    read: (file: string): string | undefined =>
      isFile(file)
        ? fs.readFileSync(path.join(root, file), "utf8")
        : undefined,
    exists: (target: string): boolean =>
      fs.existsSync(path.join(root, target)),
  };
}

/** A tree over a `{ path: text }` file map, such as a scaffold's. */
function mapTree(files: Record<string, string>): ITree {
  const folders: Set<string> = new Set();
  for (const file of Object.keys(files))
    for (
      let folder: string = path.posix.dirname(file);
      folder !== ".";
      folder = path.posix.dirname(folder)
    )
      folders.add(folder);
  return {
    pages: Object.keys(files).filter((file: string): boolean =>
      file.endsWith(".md"),
    ),
    read: (file: string): string | undefined =>
      Object.hasOwn(files, file) ? files[file] : undefined,
    exists: (target: string): boolean => {
      const trimmed: string = target.replace(/\/+$/u, "");
      return (
        Object.hasOwn(files, trimmed) ||
        folders.has(trimmed) ||
        trimmed === ""
      );
    },
  };
}

/**
 * Every link of every page that does not reach its file or heading.
 *
 * Ported from `remark-validate-links` 13.1.0
 * (remarkjs/remark-validate-links@22799a03c5412aab5dd24e70158b1b71ff6ac971,
 * `lib/index.js`: the `visit` over each tree, `urlToPath` and `normalize`),
 * reduced to relative files.
 */
function broken(tree: ITree, graph?: Map<string, Set<string>>): IBroken[] {
  const parsed: Map<string, Root> = new Map();
  const parse = (page: string): Root | undefined => {
    let root: Root | undefined = parsed.get(page);
    if (root === undefined) {
      const text: string | undefined = tree.read(page);
      if (text === undefined) return undefined;
      root = fromMarkdown(text);
      parsed.set(page, root);
    }
    return root;
  };
  const headings: Map<string, Set<string>> = new Map();
  const anchors = (page: string): Set<string> => {
    const known: Set<string> | undefined = headings.get(page);
    if (known !== undefined) return known;
    const ids: Set<string> = new Set();
    const unique: (text: string) => string = slugger();
    const root: Root | undefined = parse(page);
    if (root !== undefined)
      visit(root, (node: Nodes): void => {
        if (node.type === "heading")
          ids.add(
            unique(
              markdownText(node, {
                includeHtml: false,
                includeImageAlt: false,
              }),
            ),
          );
      });
    headings.set(page, ids);
    return ids;
  };

  const found: IBroken[] = [];
  for (const page of tree.pages) {
    const root: Root | undefined = parse(page);
    if (root === undefined) continue;
    const references: Set<string> = new Set();
    if (graph !== undefined)
      visit(root, (node: Nodes): void => {
        if (node.type === "linkReference") references.add(node.identifier);
      });
    visit(root, (node: Nodes): void => {
      if (!("url" in node) || node.url.length === 0) return;
      const reason: IBroken["reason"] | null = follow(
        tree,
        page,
        node.url,
        node.type === "image",
        anchors,
        node.type === "link" ||
          (node.type === "definition" && references.has(node.identifier))
          ? graph
          : undefined,
      );
      if (reason !== null)
        found.push({
          page,
          line: node.position?.start.line ?? 0,
          url: node.url,
          reason,
        });
    });
  }
  return found;
}

/**
 * Why a link from a page does not arrive, or `null` when it does or leaves
 * for another site.
 */
function follow(
  tree: ITree,
  page: string,
  url: string,
  image: boolean,
  anchors: (page: string) => Set<string>,
  graph: Map<string, Set<string>> | undefined,
): IBroken["reason"] | null {
  if (/^[a-z][a-z\d+.-]*:/iu.test(url) || url.startsWith("//")) return null;

  // Drop a query, but keep a `?` inside the anchor.
  let value: string = url;
  let sign: number = value.indexOf("#");
  const question: number = value.indexOf("?");
  if (question !== -1 && (sign === -1 || sign > question)) {
    value = value.slice(0, question) + (sign === -1 ? "" : value.slice(sign));
    sign = value.indexOf("#");
  }
  // An image's `#` is its own metadata, not a heading.
  if (sign !== -1 && image) {
    value = value.slice(0, sign);
    sign = -1;
  }

  const file: string = decodeURIComponent(
    sign === -1 ? value : value.slice(0, sign),
  );
  const target: string =
    file.length === 0
      ? page
      : file.startsWith("/")
        ? path.posix.normalize(file.slice(1))
        : path.posix.join(path.posix.dirname(page), file);
  if (target === ".." || target.startsWith("../")) return "outside the tree";
  if (!tree.exists(target)) return "missing file";
  if (!image && target !== page && graph?.has(target))
    graph.get(page)?.add(target);
  if (sign === -1 || !target.endsWith(".md")) return null;
  return anchors(target).has(value.slice(sign + 1).toLowerCase())
    ? null
    : "missing heading";
}

/**
 * GitHub's anchors for one page's headings, in order: each repeat of a slug
 * gets the next `-<n>`. Ported from `BananaSlug.slug` in `github-slugger`
 * (Flet/github-slugger@3461c4350868329c8530904d170358bca1d31448,
 * `index.js`).
 */
function slugger(): (text: string) => string {
  const occurrences: Map<string, number> = new Map();
  return (text: string): string => {
    const original: string = slug(text);
    let result: string = original;
    while (occurrences.has(result)) {
      const count: number = occurrences.get(original)! + 1;
      occurrences.set(original, count);
      result = `${original}-${count}`;
    }
    occurrences.set(result, 0);
    return result;
  };
}

/** Call `enter` on a node and every node below it, in document order. */
function visit(node: Nodes, enter: (node: Nodes) => void): void {
  enter(node);
  if ("children" in node)
    for (const child of node.children) visit(child, enter);
}
