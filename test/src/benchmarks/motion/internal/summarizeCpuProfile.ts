import * as fs from "node:fs";
import type { Profiler } from "node:inspector/promises";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Give the self time of a processor profile by workspace member and by function.
 *
 * A function belongs to the nearest folder with a `package.json`, or to
 * `node_modules`, to Node itself or to the garbage collector.
 *
 * @param roots Checkouts the profiled sources may lie in.
 */
export function summarizeCpuProfile(
  profile: Profiler.Profile,
  roots: readonly string[],
): summarizeCpuProfile.ISummary {
  const nodes: Map<number, Profiler.ProfileNode> = new Map(
    profile.nodes.map((node: Profiler.ProfileNode) => [node.id, node]),
  );
  const selfUs: Map<number, number> = new Map();
  const { samples = [], timeDeltas = [] } = profile;
  for (const [index, id] of samples.entries())
    selfUs.set(id, (selfUs.get(id) ?? 0) + (timeDeltas[index] ?? 0));
  const members: Map<string, number> = new Map();
  const spots: Map<string, summarizeCpuProfile.ISpot> = new Map();
  let activeUs: number = 0;
  let idleUs: number = 0;
  for (const [id, us] of selfUs) {
    const { functionName, url, lineNumber } = nodes.get(id)!.callFrame;
    if (functionName === "(idle)" || functionName === "(root)") {
      idleUs += us;
      continue;
    }
    activeUs += us;
    const { file, member } = functionName === "(garbage collector)"
      ? { file: "", member: "garbage collector" }
      : locate(url, roots);
    members.set(member, (members.get(member) ?? 0) + us);
    const spot: summarizeCpuProfile.ISpot = {
      name: functionName || "(anonymous)",
      file,
      line: Math.max(0, lineNumber + 1),
      selfMs: us / 1000,
    };
    const key: string = JSON.stringify([spot.name, spot.file, spot.line]);
    spots.set(key, {
      ...spot,
      selfMs: spot.selfMs + (spots.get(key)?.selfMs ?? 0),
    });
  }
  return {
    activeMs: activeUs / 1000,
    idleMs: idleUs / 1000,
    members: Object.fromEntries([...members]
      .sort(([, a]: [string, number], [, b]: [string, number]): number => b - a)
      .map(([member, us]: [string, number]): [string, number] => [member, us / 1000])),
    functions: [...spots.values()]
      .sort((
        a: summarizeCpuProfile.ISpot,
        b: summarizeCpuProfile.ISpot,
      ): number => b.selfMs - a.selfMs)
      .slice(0, 20),
    ...listStages(profile, selfUs, roots),
  };
}

/** Give the time of the workspace's functions with everything they call, the longest first. */
function listStages(
  { nodes, samples = [], timeDeltas = [] }: Profiler.Profile,
  selfUs: ReadonlyMap<number, number>,
  roots: readonly string[],
): Pick<summarizeCpuProfile.ISummary, "operations" | "passes" | "stages" | "pose" | "corrections" | "clearances"> {
  const parents: Map<number, Profiler.ProfileNode> = new Map(
    nodes.flatMap((node: Profiler.ProfileNode) =>
      (node.children ?? []).map(
        (child: number): [number, Profiler.ProfileNode] => [child, node],
      ),
    ),
  );
  const stages: Map<string, summarizeCpuProfile.IStage> = new Map();
  // Map identity before taking the top sixty. A bundle may suffix a name with a number.
  const solves = new Set<number>();
  const yields = new Set<number>();
  const owners: ReadonlyMap<string, string> = new Map([
    ["correctSpans", "span-correcting"],
    ["solveSecond", "target-solving"],
    ["checkMovement", "leg-solving"],
    ["measureClearances", "clearance-measuring"],
  ]);
  const paths = new Map<number, string>();
  const operations = new Map<number, string>();
  const operationUs = new Map<string, number>();
  const passes = new Map<number, string>();
  const passUs = new Map<string, number>();
  for (const { id, callFrame: { functionName, url } } of nodes) {
    const file = url.replaceAll("\\", "/");
    const operation = operationOf(functionName, file);
    if (operation) operations.set(id, operation);
    const pass = functionName === "(garbage collector)" ? "garbage collector" : passOf(file);
    if (pass) passes.set(id, pass);
    if (/^(?:perform|solvePose)\d*$/u.test(functionName) &&
      locate(url, roots).file === "packages/kinematics/src/internal/pose-solve/solvePose.ts")
      solves.add(id);
    if (/^yieldRates\d*$/u.test(functionName) &&
      locate(url, roots).file === "packages/kinematics/src/internal/pose-solve/yieldRates.ts")
      yields.add(id);
    const name = functionName.replace(/\d+$/u, "");
    const folder = owners.get(name);
    if (
      folder &&
      locate(url, roots).file === `packages/kinematics/src/internal/${folder}/${name}.ts`
    )
      paths.set(id, name);
  }
  const inPose = new Set<number>();
  const inRates = new Set<number>();
  const inCorrection = new Set<number>();
  const inKnot = new Set<number>();
  const inCheck = new Set<number>();
  const inClearance = new Set<number>();
  for (const node of nodes) {
    const us: number | undefined = selfUs.get(node.id);
    if (us === undefined) continue;
    if (["(idle)", "(root)"].includes(node.callFrame.functionName)) continue;
    let operation: string | undefined;
    let pass: string | undefined;
    // A function that calls itself counts once for each sample.
    let belowRates = false;
    let belowKnot = false;
    let belowCheck = false;
    const seen: Set<string> = new Set();
    for (
      let at: Profiler.ProfileNode | undefined = node;
      at !== undefined;
      at = parents.get(at.id)
    ) {
      operation ??= operations.get(at.id);
      pass ??= passes.get(at.id);
      if (solves.has(at.id)) {
        inPose.add(node.id);
        if (belowRates) inRates.add(node.id);
      }
      if (yields.has(at.id)) belowRates = true;
      switch (paths.get(at.id)) {
        case "correctSpans":
          inCorrection.add(node.id);
          if (belowKnot) inKnot.add(node.id);
          if (belowCheck) inCheck.add(node.id);
          break;
        case "solveSecond":
          belowKnot = true;
          break;
        case "checkMovement":
          belowCheck = true;
          break;
        case "measureClearances":
          inClearance.add(node.id);
          break;
        case undefined:
          break;
      }
      const { functionName: name, url, lineNumber } = at.callFrame;
      const key: string = JSON.stringify([name, url, lineNumber]);
      if (name === "" || seen.has(key)) continue;
      seen.add(key);
      const totalMs: number = us / 1000 + (stages.get(key)?.totalMs ?? 0);
      stages.set(key, { name, file: url, totalMs });
    }
    const owner = operation ?? "other";
    operationUs.set(owner, (operationUs.get(owner) ?? 0) + us);
    const bucket = pass ?? "other";
    passUs.set(bucket, (passUs.get(bucket) ?? 0) + us);
  }
  // An absent sample is different from a recorded sample lasting zero microseconds.
  const measure = (ids: ReadonlySet<number>): summarizeCpuProfile.IMeasure => {
    let count = 0;
    let us = 0;
    for (const [index, id] of samples.entries())
      if (ids.has(id)) {
        ++count;
        us += timeDeltas[index] ?? NaN;
      }
    return { samples: count, us: count && Number.isFinite(us) ? us : null };
  };
  const solve = measure(inPose);
  const rates = measure(inRates);
  const share = solve.us !== null && solve.us > 0 && rates.us !== null
    ? rates.us / solve.us
    : null;
  const longest = [...stages.values()]
    .map((stage: summarizeCpuProfile.IStage) => ({ stage, place: locate(stage.file, roots) }))
    .filter(({ place }): boolean => place.member.startsWith("packages/"))
    .map(({ stage, place }): summarizeCpuProfile.IStage => ({ ...stage, file: place.file }))
    .sort((
      a: summarizeCpuProfile.IStage,
      b: summarizeCpuProfile.IStage,
    ): number => b.totalMs - a.totalMs)
    .slice(0, 60);
  return {
    operations: Object.fromEntries([...operationUs].map(([name, us]) => [name, us / 1000])),
    passes: Object.fromEntries([...passUs].map(([name, us]) => [name, us / 1000])),
    stages: longest,
    pose: { solve, rates, share },
    corrections: {
      total: measure(inCorrection),
      knots: measure(inKnot),
      checks: measure(inCheck),
    },
    clearances: measure(inClearance),
  };
}

/** Charge shared callees to the innermost recognized motion pass. */
function passOf(file: string): string | undefined {
  if (file.endsWith("/compiler/src/internal/staging/readStaging.ts")) return "reading";
  if (file.includes("/compiler/src/internal/records/")) return "records";
  if (file.includes("/physics/src/internal/support-region/")) return "support";
  const path = file.split("/kinematics/src/internal/")[1];
  if (!path) return undefined;
  if (/^mass-(?:leading|movement)\//u.test(path)) return "mass";
  if (path.startsWith("span-correcting/")) return "correction";
  if (/^(?:staging-reporting|clearance-measuring|statement-measuring|condition-judging)\//u.test(path) ||
      /^(?:least-work|leg-solving)\/checkMovement\.ts$/u.test(path))
    return "validation";
  if (/^(?:pose-solve|target-solving|ranked-program|limb-ik)\//u.test(path))
    return "solving";
  if (/^(?:solve-order|movement-plan|schedule-setting)\//u.test(path) ||
      /^least-work\/(?:traceMotionDemand|statementDemand|prepareParts|prepareWantedPlaces)\.ts$/u.test(path))
    return "planning";
  if (/^staging-(?:reading|opening)\//u.test(path)) return "reading";
  return undefined;
}

/** The closest recognized caller owns a sample, including calls into shared math and native code. */
function operationOf(name: string, url: string): string | undefined {
  if (name === "(garbage collector)") return "garbage collector";
  if (url.includes("/test/src/benchmarks/motion/"))
    return /\/(digest|stringifyObservation)\.ts$/u.test(url) ? "digest" : "harness";
  const file = url.split("/").at(-1)?.replace(/\.ts$/u, "") ?? "";
  if (url.includes("/geometry/src/internal/loft-solid/")) {
    if (/^(blendLoftReadings|cutLoftReading|readLoftComposition|pruneLoftComposition|readLoftSolid|prepareLoftSolid|prepareLoftCurves|composeLoftNodes|contourLoftComposition|shareLoftSkin|meshLoftGrid)$/u.test(file))
      return file;
    return undefined;
  }
  if (url.includes("/packages/human/src/")) {
    if (/^(join|seal|sketch|draw|register|trim|smooth|keepOuter|compose|readHumanSkinJoints)/u.test(file))
      return file;
    if (/(?:Findings|^check|^validate)/u.test(file)) return "validation";
    if (file === "prepareHumanSkinSurface") return "surface preparation";
    return undefined;
  }
  return /\/packages\/(compiler|kinematics|physics|motions)\/src\//u.exec(url)?.[1];
}

/** The result of {@link summarizeCpuProfile}. */
export declare namespace summarizeCpuProfile {
  /** One function with its own time. */
  export interface ISpot {
    /** The function's name, or `(anonymous)`. */
    readonly name: string;

    /** Path from the checkout, or the address of a source outside it. */
    readonly file: string;

    /** Line of the function in its file, counted from one. Zero when the profile gives none. */
    readonly line: number;

    /** Milliseconds in the function itself, without those it calls. */
    readonly selfMs: number;
  }

  /** One function of the workspace with the time of everything it calls. */
  export interface IStage {
    /** The function's name. */
    readonly name: string;

    /** Path from the checkout. */
    readonly file: string;

    /** Milliseconds from its calls to their returns. */
    readonly totalMs: number;
  }

  /** Samples of a call path, including the work below it. */
  export interface IMeasure {
    /** Number of samples, counting recursive frames only once per sample. */
    readonly samples: number;

    /** Inclusive microseconds, or null if absent or missing a sample duration. */
    readonly us: number | null;
  }

  /** Where the time of one profile went. */
  export interface ISummary {
    /** Milliseconds in which some function ran. */
    readonly activeMs: number;

    /** Milliseconds in which none did. */
    readonly idleMs: number;

    /** Self milliseconds by workspace member, the largest first. */
    readonly members: Readonly<Record<string, number>>;

    /** Exclusive sampled milliseconds, grouped by the nearest operation on the stack. */
    readonly operations: Readonly<Record<string, number>>;

    /** Exclusive sampled milliseconds by motion pass, including its shared callees. */
    readonly passes: Readonly<Record<string, number>>;

    /** The twenty functions with the most self time. */
    readonly functions: readonly ISpot[];

    /** The sixty named functions of the workspace that took longest with what they call. */
    readonly stages: readonly IStage[];

    /** All correction samples and their subsets inside solveSecond and the leg check. */
    readonly corrections: {
      readonly total: IMeasure;
      readonly knots: IMeasure;
      readonly checks: IMeasure;
    };

    /** Clearance measurement in all stages, including corrections. */
    readonly clearances: IMeasure;

    /** The pose solver and only the yieldRates calls below it, independent of rank. */
    readonly pose: {
      readonly solve: IMeasure;
      readonly rates: IMeasure;
      /** Fraction of solve time in yieldRates, or null without a measured ratio. */
      readonly share: number | null;
    };
  }
}

function locate(
  url: string,
  roots: readonly string[],
): { file: string; member: string } {
  if (url === "") return { file: "", member: "native" };
  if (url.startsWith("node:")) return { file: url, member: "node" };
  let file = url;
  if (url.startsWith("file:")) {
    // Archived profiles carry the runner's paths even on a different host.
    const source = new URL(url);
    file = fileURLToPath(source, { windows: source.hostname !== "" || /^\/[a-z]:\//iu.test(source.pathname) });
  }
  if (file.split(/[\\/]/u).includes("node_modules"))
    return { file, member: "node_modules" };
  for (const root of roots) {
    const relative: string = path.relative(root, file);
    if (relative.startsWith("..") || path.isAbsolute(relative)) continue;
    let folder: string = path.dirname(relative);
    while (
      folder !== "." &&
      !fs.existsSync(path.join(root, folder, "package.json"))
    )
      folder = path.dirname(folder);
    return {
      file: relative.replaceAll("\\", "/"),
      member: folder.replaceAll("\\", "/"),
    };
  }
  return { file, member: "other" };
}
