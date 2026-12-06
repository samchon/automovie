import fs from "node:fs";
import type { Profiler } from "node:inspector";
import { fileURLToPath } from "node:url";

/** Where one bundled module starts in a bundle file. */
interface IModuleStart {
  /** The bundle line, from 0, of the module's `// <path>` comment. */
  line: number;

  /** The module's source, `/`-separated from the repository root. */
  source: string;
}

/** Time spent in one function of one source file. */
interface IFrameTime {
  /** The function's name. */
  name: string;

  /** Its source, `/`-separated from the repository root. */
  source: string;

  /** Milliseconds. */
  ms: number;
}

/** Each bundle file's module starts, read once. */
const bundles: Map<string, readonly IModuleStart[]> = new Map();

/**
 * Describe one scenario's CPU profile: its wall, CPU and garbage-collection
 * time; the time charged to each package, to the test's fixtures
 * (`tooling/test-runner/src/support`), to the test's own file, to the runner, to
 * installed dependencies, to the runtime and to waiting (`idle`, such as on a
 * child process); and its eight hottest functions
 * by self time and by inclusive time, each with its source file. The runner's
 * own functions are charged to their area but never listed.
 *
 * A function in a bundle from `pnpm test:esbuild` is charged to the module
 * whose `// <path>` comment esbuild wrote last before it, read from the
 * bundle; a function run from source, to its own file. A recursive function's
 * inclusive time is its outermost call's, not the sum of its nested ones.
 *
 * @param name The scenario's name.
 * @param wallMs The scenario's wall time, milliseconds.
 * @param cpuMs The process's user and system CPU time over the scenario,
 *   milliseconds.
 * @param profile The scenario's V8 CPU profile.
 * @returns The lines to print, the summary first.
 */
export function profileLines(
  name: string,
  wallMs: number,
  cpuMs: number,
  profile: Profiler.Profile,
): string[] {
  const self: Map<number, number> = new Map();
  const samples: number[] = profile.samples ?? [];
  const deltas: number[] = profile.timeDeltas ?? [];
  for (let i: number = 0; i < samples.length; ++i)
    self.set(samples[i]!, (self.get(samples[i]!) ?? 0) + deltas[i]! / 1000);

  const nodes: Map<number, Profiler.ProfileNode> = new Map(
    profile.nodes.map(
      (node: Profiler.ProfileNode): [number, Profiler.ProfileNode] => [
        node.id,
        node,
      ],
    ),
  );
  const inclusive: Map<number, number> = new Map();
  const total = (id: number): number => {
    const known: number | undefined = inclusive.get(id);
    if (known !== undefined) return known;
    let ms: number = self.get(id) ?? 0;
    for (const child of nodes.get(id)?.children ?? []) ms += total(child);
    inclusive.set(id, ms);
    return ms;
  };

  const areas: Map<string, number> = new Map();
  const leaves: Map<string, IFrameTime> = new Map();
  const stacks: Map<string, IFrameTime> = new Map();
  for (const node of profile.nodes) {
    const frame: Profiler.ProfileNode["callFrame"] = node.callFrame;
    const source: string = sourceOf(frame.url, frame.lineNumber);
    const ms: number = self.get(node.id) ?? 0;
    const area: string = areaOf(frame.functionName, source);
    areas.set(area, (areas.get(area) ?? 0) + ms);
    if (
      source.length === 0 ||
      frame.functionName.length === 0 ||
      area === "runner"
    )
      continue;
    const key: string = `${source}#${frame.functionName}`;
    leaves.set(key, {
      name: frame.functionName,
      source,
      ms: (leaves.get(key)?.ms ?? 0) + ms,
    });
    stacks.set(key, {
      name: frame.functionName,
      source,
      ms: Math.max(stacks.get(key)?.ms ?? 0, total(node.id)),
    });
  }

  const seconds = (ms: number): string => `${(ms / 1000).toFixed(2)} s`;
  const top = (frames: Map<string, IFrameTime>): IFrameTime[] =>
    [...frames.values()]
      .filter((frame: IFrameTime): boolean => frame.ms >= 1)
      .sort((a: IFrameTime, b: IFrameTime): number => b.ms - a.ms)
      .slice(0, 8);
  const charged: string = [...areas.entries()]
    .filter(([, ms]: [string, number]): boolean => ms >= 1)
    .sort((a: [string, number], b: [string, number]): number => b[1] - a[1])
    .map(([area, ms]: [string, number]): string => `${area} ${seconds(ms)}`)
    .join(", ");
  return [
    `  PROFILE ${name}: wall ${seconds(wallMs)}, cpu ${seconds(cpuMs)}, gc ${seconds(areas.get("gc") ?? 0)}`,
    `    by area: ${charged}`,
    ...top(leaves).map(
      (frame: IFrameTime): string =>
        `    self  ${seconds(frame.ms)} ${frame.name} ${frame.source}`,
    ),
    ...top(stacks).map(
      (frame: IFrameTime): string =>
        `    stack ${seconds(frame.ms)} ${frame.name} ${frame.source}`,
    ),
  ];
}

/** The area a function's time is charged to. */
function areaOf(name: string, source: string): string {
  if (name === "(garbage collector)") return "gc";
  if (name === "(idle)") return "idle";
  const owner: RegExpExecArray | null = /^packages\/([^/]+)\//u.exec(source);
  if (owner !== null) return `packages/${owner[1]}`;
  const local: string | undefined =
    /^(?:tooling\/test-runner|test)\/src\/(.*)$/u.exec(source)?.[1];
  if (local !== undefined) {
    if (local.startsWith("support/")) return "test fixtures";
    if (local.startsWith("features/") || local.startsWith("integration/"))
      return "test case";
    return "runner";
  }
  if (source.startsWith("node_modules/")) return "dependencies";
  return "runtime";
}

/**
 * The repository source a profiled function comes from, `/`-separated from
 * the repository root; `node_modules/<package>` for an installed package; or
 * `""` for the runtime's own functions.
 */
function sourceOf(url: string, line: number): string {
  if (url.length === 0 || url.startsWith("node:")) return "";
  const file: string = url.startsWith("file:") ? fileURLToPath(url) : url;
  const posix: string = file.replaceAll("\\", "/");
  // An installed package is the last `node_modules/<name>`. A dot folder is
  // no package: ttsx runs the repository's own emit from
  // `node_modules/.cache/ttsc`.
  const installed: RegExpExecArray | undefined = [
    ...posix.matchAll(/\/node_modules\/(?!\.)(@[^/]+\/[^/]+|[^/]+)/gu),
  ].at(-1);
  if (installed !== undefined) return `node_modules/${installed[1]}`;

  const starts: readonly IModuleStart[] = moduleStarts(file);
  if (starts.length !== 0) {
    let low: number = 0;
    let high: number = starts.length;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      if (starts[middle]!.line <= line) low = middle + 1;
      else high = middle;
    }
    return starts[low - 1]?.source ?? "";
  }
  const at: number = Math.max(
    posix.lastIndexOf("/packages/"),
    posix.lastIndexOf("/tooling/test-runner/src/"),
    posix.lastIndexOf("/test/src/"),
  );
  return at === -1 ? posix : posix.slice(at + 1);
}

/**
 * Where each bundled module starts in a bundle file, from the `// <path>`
 * comment esbuild writes before it; none for a file that is no bundle. The
 * bundle is only read.
 */
function moduleStarts(file: string): readonly IModuleStart[] {
  const known: readonly IModuleStart[] | undefined = bundles.get(file);
  if (known !== undefined) return known;
  const starts: IModuleStart[] = [];
  if (file.endsWith(".mjs") && fs.existsSync(file))
    fs.readFileSync(file, "utf8")
      .split("\n")
      .forEach((text: string, line: number): void => {
        const match: RegExpExecArray | null =
          /^\/\/ (?:\.\.\/)*((?:packages|src)\/[\w./-]+\.tsx?)\s*$/u.exec(text);
        if (match !== null)
          starts.push({
            line,
            source: match[1]!.startsWith("src/")
              ? `tooling/test-runner/${match[1]}`
              : match[1]!,
          });
      });
  bundles.set(file, starts);
  return starts;
}
