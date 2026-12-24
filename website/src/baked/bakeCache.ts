import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { workspaceModules } from "@automovie/config/workspace-modules";
import type { IPlaygroundComposition } from "@automovie/gallery";
import type { checkSceneTakes } from "@automovie/gallery/checks";
import { digestBakeFiles } from "./digestBakeFiles";

const SITE: string = fs.realpathSync(path.resolve(__dirname, "../.."));

/**
 * The source trees a take depends on: the gallery, whose modules compute it, and
 * every workspace package the gallery needs when it runs. Page rendering is
 * independent of the take inputs. The fingerprint also hashes every module the
 * computation actually loads, so an import outside these trees still
 * invalidates the takes.
 */
const SOURCES: readonly string[] = [
  ...new Set(
    workspaceModules(path.join(SITE, "../gallery")).map(({ folder }): string =>
      relative(path.join(folder, "src")),
    ),
  ),

  // The installed versions, such as the physics engine a take may run.
  "../pnpm-lock.yaml",
];

/** Bump to recompute every take when what is stored changes. */
const VERSION: string = "3";

/**
 * The entry modules of what a process computes and stores. Their loaded closure
 * is part of the fingerprint.
 */
const ENTRIES: readonly string[] = [
  require.resolve("../../../gallery/src/takes/package/TakeCompute.ts"),
  require.resolve("../../../gallery/src/baked/BakedTake.ts"),
];

/**
 * The entry modules of the scene checks' verdict: the named checks that judge
 * a played take and the admission that plays it. The checks import the
 * admission only for its types, so both are entries.
 */
const CHECKS: readonly string[] = [
  require.resolve("../../../gallery/src/checks/sceneChecks.ts"),
  require.resolve("../../../gallery/src/checks/checkSceneTakes.ts"),
];

/**
 * Where the gallery bake keeps its verified results, and the input keys they
 * are kept under.
 *
 * The bake and the scene checks derive the same keys from the same inputs, so
 * the scene checks find a take's verdict only when the bake played that take
 * from byte-identical inputs and judged it with byte-identical checks.
 */
export namespace bakeCache {
  /**
   * The cache's folder: `AUTOMOVIE_BAKE_CACHE`, or `.bake-cache` in the site. A
   * qualification run can keep its cache apart from the normal website output.
   */
  export const DIRECTORY: string = path.resolve(
    process.env.AUTOMOVIE_BAKE_CACHE ?? path.join(SITE, ".bake-cache"),
  );

  /** The folder of verified results, which CI keeps between runs. */
  export const RESULTS: string = path.join(DIRECTORY, "results");

  /** Verdicts for completed scene checks outside the bake's take roster. */
  export const SCENE_CHECKS: string = path.join(DIRECTORY, "scene-checks");

  /**
   * Bind the source tree before the runner loads its catalog and checks. The
   * loaded modules will identify the actual cache keys, but a later file hash
   * alone cannot tell if the parent loaded the previous version of a module.
   */
  export function loadDigest(): string {
    return digestBakeFiles(
      [{ prefix: LOAD_PREFIX, files: sources([...SOURCES, ...LOAD]) }],
      read,
    )[0]!;
  }

  /** Source digests that bind take and verdict keys to one snapshot. */
  export interface IInputs {
    sources: string;
    checks: string;
  }

  /** Read overlapping source trees and loaded modules once per selection. */
  export function select(initial: string): IInputs {
    const takes: Set<string> = sources(SOURCES);
    const loaded: Set<string> = sources(LOAD, new Set(takes));
    const judges: Set<string> = new Set();
    includeModules(ENTRIES, takes, ["src", "../gallery/src", "../packages"]);
    includeModules(CHECKS, judges, [
      "scripts",
      "src",
      "../gallery/src",
      "../packages",
    ]);
    const [current, fingerprint, checks]: string[] = digestBakeFiles(
      [
        { prefix: LOAD_PREFIX, files: loaded },
        { prefix: `${VERSION}\0${process.version}\0`, files: takes },
        { prefix: `checks\0${process.version}\0`, files: judges },
      ],
      read,
    );
    assertLoaded(initial, current!);
    return { sources: fingerprint!, checks: checks! };
  }

  /** Reject source changes during loading, computation or publication. */
  export function assertLoaded(
    initial: string,
    current: string = loadDigest(),
  ): void {
    if (current !== initial)
      throw new Error("Gallery sources changed while verification loaded its inputs");
  }

  /**
   * The key a take is kept under: the fingerprint, the scene rate and the whole
   * composition.
   *
   * @param fingerprint The selected take sources.
   * @param composition What the take performs.
   * @param fps The take's sampling rate.
   * @returns The hex key.
   */
  export function take(
    fingerprint: string,
    composition: IPlaygroundComposition,
    fps: number,
  ): string {
    return crypto
      .createHash("sha256")
      .update(encodeCanonical([fingerprint, fps, composition]))
      .digest("hex");
  }

  /** Reject conclusions filed after a process could have loaded different inputs. */
  export function assertCurrent(initial: string, selected: IInputs): void {
    const current: IInputs = select(initial);
    if (current.sources !== selected.sources || current.checks !== selected.checks)
      throw new Error("Gallery sources changed after verification selected its inputs");
  }

  /**
   * The key the scene checks' verdict on one played take is kept under: the
   * take's own key, the checks' digest and the take's place in its scene, which
   * selects the readers and names the take in every reason.
   *
   * @param take What `take` returned for the take's composition.
   * @param checks The selected verdict sources.
   * @param job The take's place in its scene.
   * @returns The hex key.
   */
  export function check(
    take: string,
    checks: string,
    job: checkSceneTakes.ITakeJob,
  ): string {
    return crypto
      .createHash("sha256")
      .update(encodeCanonical([take, checks, job]))
      .digest("hex");
  }

  /**
   * A take's result file.
   *
   * @param directory The folder.
   * @param key The take's key.
   * @returns The file's path.
   */
  export function resultPath(directory: string, key: string): string {
    return path.join(directory, `${key}.result`);
  }

  /**
   * A verdict's file.
   *
   * @param directory The folder.
   * @param key The verdict's key.
   * @returns The file's path.
   */
  export function checkPath(directory: string, key: string): string {
    return path.join(directory, `${key}.check`);
  }
}

const LOAD: readonly string[] = ["scripts", "src/baked", "src/motions"];
const LOAD_PREFIX: string = "gallery-load\0";

function sources(
  roots: readonly string[],
  files: Set<string> = new Set(),
): Set<string> {
  for (const source of roots) {
    const root: string = path.join(SITE, source);
    if (fs.statSync(root).isDirectory()) tree(root, files);
    else files.add(relative(root));
  }
  return files;
}

/** Keep the entire fallback tree if the loaded graph misses an entry. */
function includeModules(
  entries: readonly string[],
  files: Set<string>,
  fallback: readonly string[],
): void {
  const stack: NodeJS.Module[] = [];
  for (const entry of entries) {
    const loaded: NodeJS.Module | undefined = require.cache[entry];
    if (loaded !== undefined) stack.push(loaded);
  }
  if (stack.length !== entries.length) sources(fallback, files);
  const seen: Set<NodeJS.Module> = new Set();
  while (stack.length !== 0) {
    const node: NodeJS.Module = stack.pop()!;
    if (
      seen.has(node) ||
      node.filename.includes(`${path.sep}node_modules${path.sep}`)
    )
      continue;
    seen.add(node);
    files.add(relative(node.filename));
    stack.push(...node.children);
  }
}

/* Add production files. Loaded test helpers still count through `includeModules`. */
function tree(root: string, files: Set<string>): void {
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full: string = path.join(root, entry.name);
    if (entry.isDirectory()) {
      if (
        entry.name === "node_modules" ||
        (entry.name === "test" && path.basename(root) === "internal")
      )
        continue;
      tree(full, files);
    } else if (
      !/\.test\.tsx?$/u.test(entry.name) &&
      (entry.isFile() || (entry.isSymbolicLink() && fs.statSync(full).isFile()))
    )
      files.add(relative(full));
  }
}

function relative(file: string): string {
  return path.relative(SITE, file).replaceAll("\\", "/");
}

function read(name: string): Buffer {
  return fs.readFileSync(path.join(SITE, name));
}

/**
 * Deterministic canonical encoding matching AutoMovieCompiler's content encoder:
 * length-framed strings/arrays/objects, UTF-16 code-unit sorted object keys,
 * and IEEE-754 little-endian doubles (preserving -0 vs +0).
 *
 * @todo Waits for the compiler to publish its digest of a value. Then this copy
 *   goes.
 */
function encodeCanonical(value: unknown): Uint8Array {
  let bytes: Uint8Array = new Uint8Array(256);
  let view: DataView = new DataView(bytes.buffer);
  let offset: number = 0;

  function reserve(count: number): number {
    const start: number = offset;
    offset += count;
    if (offset > bytes.length) {
      const next: Uint8Array = new Uint8Array(Math.max(offset, bytes.length * 2));
      next.set(bytes.subarray(0, start));
      bytes = next;
      view = new DataView(bytes.buffer);
    }
    return start;
  }

  function tag(kind: number): void {
    const at: number = reserve(1);
    bytes[at] = kind;
  }

  function writeFloat64(num: number): void {
    const at: number = reserve(8);
    view.setFloat64(at, num, true);
  }

  function writeString(text: string): void {
    writeFloat64(text.length);
    let at: number = reserve(text.length * 2);
    for (let i: number = 0; i < text.length; ++i, at += 2)
      view.setUint16(at, text.charCodeAt(i), true);
  }

  function write(item: unknown): void {
    if (item === null) return tag(2);
    switch (typeof item) {
      case "undefined":
        return tag(1);
      case "boolean":
        return tag(item ? 4 : 3);
      case "number":
        tag(5);
        return writeFloat64(item);
      case "string":
        tag(6);
        return writeString(item);
      case "object":
        break;
      default:
        throw new TypeError(`Unsupported bake cache key value type: ${typeof item}`);
    }
    if (Array.isArray(item)) {
      tag(7);
      writeFloat64(item.length);
      for (let i: number = 0; i < item.length; ++i)
        if (Object.hasOwn(item, i)) write(item[i]);
        else tag(0);
      return;
    }
    tag(10);
    const keys: string[] = Object.keys(item).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    writeFloat64(keys.length);
    for (const key of keys) {
      writeString(key);
      write((item as Record<string, unknown>)[key]);
    }
  }

  write(value);
  return bytes.subarray(0, offset);
}
