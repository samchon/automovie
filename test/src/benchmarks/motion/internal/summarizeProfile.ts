import type { buildHuman } from "./buildHuman.ts";
import type { readWalk } from "./readWalk.ts";

interface IRun {
  revision: string;
  run: string;
  cases: string[];
  started?: number;
}

interface IPhase {
  phase: string;
  label?: string;
  atUs: number;
  cpuUs: { user: number; system: number };
  heapBytes: number;
  externalBytes: number;
  maxRssKiB: number;
}

interface ITiming {
  wallMs: number;
  compileMs: number;
  readerMs?: number;
}

interface IRunner {
  cpu: string;
  threads: number;
  node: string;
}

interface ICast {
  stage: "row";
  workload: "cast";
  input: { count: string; subjects: string };
  outcome: string;
  firstPrepare: ITiming;
  repeatPrepare: ITiming;
  edit: ITiming;
  revert: ITiming;
  sample: { frames: number; p50Ms: number; p95Ms: number };
  verify: { wallMs: number };
  inputHash: string;
  outputHash: string;
  findingsHash: string;
  editHash: string;
}

interface IFlatWalk {
  stage: "row";
  workload: "flat-walk";
  input: { request: string };
  outcome: string;
  compileMs: number;
  inputHash: string;
  outputHash: string;
  reportHash?: string;
  findings: unknown[];
  findingsHash: string;
}

type IResult =
  | ICast
  | IFlatWalk
  | { stage: "error"; message: string }
  | ({ stage: "module-load"; seed: number; workload: string; counts: unknown; castCounts: boolean } & IRunner)
  | ({ stage: "bootstrap"; arch: string; platform: string; release: string; memoryBytes: number;
      fixture: string; detail: string; profile: boolean; uptimeMs: number } & IRunner)
  | ({ stage: "mesh" } & ReturnType<ReturnType<typeof buildHuman>>)
  | { stage: "lofts"; union: number; difference: number; parts: number; built: number; placements: number };

type Counts = Record<string, number>;
type Hashes = Record<string, string>;

interface ISlice {
  phase: string;
  members: Counts;
  operations: Counts;
  passes: Counts;
}

interface IFinding {
  path: string;
  reason: string;
}

interface IObservation {
  phase: string;
  value: unknown;
}

interface ICheckpoint extends Pick<IPhase, "atUs" | "cpuUs"> {
  calls: Counts;
  stack: string;
}

interface IRequest {
  work: Counts;
  calls: Counts;
  findings?: { errors: IFinding[]; warnings: IFinding[] };
  errors?: IFinding[];
  hash: string;
  components?: Hashes;
  misses?: string[];
  metrics?: ReturnType<typeof readWalk>["metrics"];
}

interface IAudit {
  input?: string;
  outputs: Hashes;
  components: Record<string, Hashes>;
}

function byName(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function ms(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function cpu(a: IPhase, b: Pick<IPhase, "cpuUs">): number {
  return (b.cpuUs.user + b.cpuUs.system - a.cpuUs.user - a.cpuUs.system) / 1000;
}

function ranked(counts: Counts) {
  return Object.entries(counts).sort(([, a], [, b]) => b - a);
}

function category(reason: string): string {
  if (reason.includes(" walk.")) return "Work";
  if (reason.endsWith(" failed")) return "Compilation or reader";
  if (reason.includes(" differs from fresh")) return "Fresh comparison";
  if (reason.includes(" changed ") || reason.endsWith(" changed")) return "Pose or retained result";
  if (/ (?:touch|stance)\d+ (?:patch|origin|tilt)$/u.test(reason)) return "Stance";
  return "Playback";
}

/** Aggregate each case independently so a missing artifact or truncated line cannot hide its peers. */
export function summarizeProfile(run: IRun, read: (path: string) => string | undefined) {
  const lines = [
    "## Human construction and walking at " + run.revision,
    "[Job durations and logs](" + run.run + "). Each case starts a fresh Node process. Check runner settings before comparing times.",
    "Human-first, wall and flat cases provide baseline timings. People and human-stacks sample CPU. Audit counts and timings are diagnostic.",
    "Each walker takes four steps over 1.25 m. The constrained cast edits only the last to 1.30 m. Seek verification includes hashing.",
    "Phase durations cover consecutive boundaries. Baseline request timings exclude publication. CPU views describe the same samples and must not be added.",
    "The audit-2 case retains the editing session. The audit-2-fresh case opens an independent session for each control. Changes from the original pose are separate from disagreement between sessions.",
  ];
  const failures: string[] = [];
  const casts = new Map<string, ICast>();
  const flat = new Map<string, IFlatWalk>();
  const audits = new Map<string, IAudit>();
  const meshes = new Map<string, ReturnType<ReturnType<typeof buildHuman>>>();
  let firstUs: number | undefined;
  let sampledVerified = !run.cases.includes("human-stacks");
  let started: number | undefined;
  for (const name of [...run.cases].sort(byName)) {
    const previousFailures = failures.length;
    lines.push("", "### " + name);
    const fail = (reason: string) => failures.push(name + " " + reason);
    function rows<T>(file: string): T[] {
      const content = read(name + "/" + file);
      const result: T[] = [];
      for (const line of content?.split("\n") ?? []) {
        if (!line.trim()) continue;
        try {
          const row = JSON.parse(line);
          if (!row || typeof row !== "object" || Array.isArray(row)) throw new Error("Expected a profile record in " + file);
          result.push(row);
        } catch {
          fail("has an incomplete record in " + file);
        }
      }
      return result;
    }
    function metadata<T>(file: string): T | undefined {
      const content = read(name + "/" + file);
      if (content === undefined) return;
      try {
        return JSON.parse(content);
      } catch {
        fail("has invalid " + file);
        return;
      }
    }
    try {
      const info = metadata<IRun & { case: string }>("run.json");
      if (!info || info.case !== name || info.revision !== run.revision || info.run !== run.run) {
        fail(info ? "missing or mismatched run metadata" : "missing run metadata or artifact");
        lines.push("Cannot verify capture origin.");
        continue;
      }
      if (info.started !== undefined && (started === undefined || info.started < started)) started = info.started;
      const done = metadata<{ wallMs: number; exit: number }>("completion.json");
      if (done) {
        lines.push("Process wall " + done.wallMs + " ms. Exit " + done.exit + ".");
        if (done.exit !== 0) fail("exit " + done.exit);
      } else {
        const stop = metadata<{ elapsedMs: number; limitMs: number }>("interruption.json");
        const reason = stop && stop.elapsedMs >= stop.limitMs ? "timeout" : "interrupted";
        fail(reason);
        lines.push("Capture " + reason + (stop ? " after " + stop.elapsedMs + " ms" : "") + ". Only completed records are available.");
      }

      const results = rows<IResult>("result.jsonl");
      const load = results.find((row) => row.stage === "module-load");
      if (load) lines.push("Runner " + load.cpu + ", " + load.threads + " logical CPUs, Node " + load.node + ", seed " + load.seed + ".");
      const errors = results.filter((row) => row.stage === "error");
      const phases = rows<IPhase>("phases.jsonl");
      if (!phases.length) {
        if (!name.startsWith("wall-")) fail("has no phase records");
      } else {
        lines.push("", "| Phase | Wall ms | Process CPU ms | Heap at end MiB | External at end MiB | Peak RSS so far MiB |",
          "| --- | ---: | ---: | ---: | ---: | ---: |");
        for (let i = 1; i < phases.length; ++i) {
          const a = phases[i - 1]!, b = phases[i]!;
          lines.push("| " + [a.phase + (a.label ? " " + a.label : ""), (b.atUs - a.atUs) / 1000, cpu(a, b),
            ms(b.heapBytes / 1048576), ms(b.externalBytes / 1048576), ms(b.maxRssKiB / 1024)].join(" | ") + " |");
        }
        lines.push("", "Last boundary " + phases.at(-1)!.phase + ".");
      }
      const observations = rows<IObservation>("observations.jsonl");
      const audit = name.startsWith("audit-");
      if (errors.length && (!audit || !observations.some((row) => row.phase === "complete.observed")))
        lines.push(...errors.map(({ message }) => "- Runner error " + message));

      if (name === "flat-motion" || name === "flat-checked") {
        const request = name.slice("flat-".length);
        const measured = results.filter((row) => row.stage === "row");
        const row = measured[0];
        const hash = (value: unknown) => typeof value === "string" && /^[0-9a-f]{64}$/u.test(value);
        if (done?.exit !== 0 || errors.length || results.length !== 2 || results[0] !== load ||
          load?.workload !== "flat-walk" ||
          load.seed !== 307 || load.counts !== null || load.castCounts !== false ||
          phases.map(({ phase }) => phase).join("/") !== "declare/" + request + "/consume/closed" ||
          phases.some(({ atUs }, i) => !Number.isSafeInteger(atUs) || atUs < 0 ||
            (i > 0 && atUs < phases[i - 1]!.atUs)) ||
          measured.length !== 1 || row?.workload !== "flat-walk" || row.outcome !== "measured" ||
          row.input?.request !== request || !Number.isFinite(row.compileMs) || row.compileMs < 0 ||
          !Array.isArray(row.findings) || ![row.inputHash, row.outputHash, row.findingsHash].every(hash) ||
          (request === "checked" ? !hash(row.reportHash) : row.reportHash !== undefined)) {
          fail("requires one uninstrumented cold " + request + " request with complete evidence");
        } else {
          flat.set(name, row);
          lines.push("First staging." + (request === "motion" ? "motion" : "compile with report") +
            " " + ms(row.compileMs) + " ms. Ordered findings " + row.findings.length + ".",
            "Input SHA-256 " + row.inputHash + ". Motion SHA-256 " + row.outputHash + ".");
        }
        continue;
      }
      if (audit) {
        const result: IAudit = { outputs: {}, components: {} };
        audits.set(name, result);
        // Teardown runs even after a throw. Its boundary does not finish the failed request.
        const last = phases.at(-1)?.phase === "closed" ? phases.at(-2) : phases.at(-1);
        const completed = describeAudit(name, observations, last, result, lines);
        if (!completed) fail("has no final audit");
        else if (completed.length) fail("audit discrepancies");
        continue;
      }

      if (name.startsWith("human-")) {
        const boot = results.find((row) => row.stage === "bootstrap");
        if (boot) lines.push("Runner " + [boot.platform, boot.arch, boot.release, boot.cpu, boot.threads + " logical CPUs",
          Math.round(boot.memoryBytes / 1048576) + " MiB", "Node " + boot.node].join(", ") + ".",
          "Input " + boot.fixture + ", " + boot.detail + ". Startup through setup " + ms(boot.uptimeMs) + " ms.");
        const builds = results.filter((row) => row.stage === "mesh");
        const mesh = builds[0];
        if (builds.length !== 1 || !mesh || ![mesh.digest, mesh.inputHash, mesh.boundaryHash].every(
          (hash) => typeof hash === "string" && /^[0-9a-f]{64}$/u.test(hash),
        ) || ![mesh.vertices, mesh.triangles].every(
          (value) => Number.isSafeInteger(value) && value > 0,
        ) || mesh.vertices !== mesh.normals || !Array.isArray(mesh.diagnostics) ||
          !mesh.diagnostics.every((note) => note && [note.node, note.contract, note.detail]
            .every((field) => typeof field === "string"))) {
          fail("requires one fully consumed mesh, its input, ordered findings and boundary paths");
        } else {
          if (!Number.isSafeInteger(mesh.boundaryCount) || mesh.boundaryCount <= 0)
            fail("requires one fully consumed mesh, its input, ordered findings and boundary paths. " +
              "Missing or invalid physical boundary count.");
          else meshes.set(name, mesh);
          const { inspection } = mesh;
          if (mesh.diagnostics.some(({ node }) => node === "skin"))
            fail("has unresolved surface construction findings");
          if (!inspection || inspection.vertices !== mesh.vertices || inspection.triangles !== mesh.triangles ||
            inspection.components !== 1 || inspection.eulerCharacteristic !== 2 || inspection.closedSphereLike !== true ||
            inspection.selfIntersections !== 0 || !Array.isArray(inspection.findings) || inspection.findings.length)
            fail("requires an independently inspected sealed mesh without geometric defects");
          if (Array.isArray(inspection?.findings))
            for (const finding of inspection.findings) lines.push("- " + finding.kind + ". " + finding.detail);
          lines.push("Consumed " + mesh.vertices + " vertices, " + mesh.triangles + " triangles and " + mesh.normals + " normals. SHA-256 " + mesh.digest + ".");
          lines.push("Input SHA-256 " + mesh.inputHash + ". " + mesh.boundaryCount +
            " physical paths, SHA-256 " + mesh.boundaryHash + ". Ordered findings " + mesh.diagnostics.length + ".");
          for (const note of mesh.diagnostics) lines.push("- " + note.node + " " + note.contract + ". " + note.detail);
        }
        const expected = ["call", "preparation", "surface", "human.surfaceMeasures", "human.surfaceHead",
          "human.sketchSkin", "human.fitTrunk", "human.sketchFace", "human.sketchBody",
          "human.faceStations", "human.oralLining", "human.buildSurface", "human.prepareField",
          "human.buildCharts", "human.contour", "human.finalize", "human.sealLips", "human.sealedClearance",
          "human.registerSurface", "trim", "normals", "materialized", "consume", "inspect", "complete"];
        if (phases.length !== expected.length || phases[0]?.label !== "1" ||
          phases.some((p, i) => p.phase !== expected[i] || !Number.isSafeInteger(p.atUs) ||
            p.atUs < 0 || (i > 0 && p.atUs < phases[i - 1]!.atUs)))
          fail("requires one ordered fresh construction through mesh consumption. Observed " +
            phases.map(({ phase }) => phase).join(", "));
        if (boot?.fixture !== "HUMAN_CAST.hana" || boot.detail !== "coordinates" ||
          boot.profile !== (name === "human-stacks") || results.filter((r) => r.stage === "bootstrap").length !== 1 ||
          errors.length) fail("has no matching successful construction setup");
        if (name === "human-first") {
          const start = phases.find((p) => p.phase === "preparation");
          const end = phases.find((p) => p.phase === "materialized");
          if (start && end && end.atUs > start.atUs && done?.exit === 0 && failures.length === previousFailures) {
            firstUs = end.atUs - start.atUs;
            lines.push("**First construction " + firstUs / 1000 + " ms.**");
          } else lines.push("First construction unverified. No target verdict.");
          lines.push("Includes preparation through materialization. Cleanup, full mesh consumption and independent inspection follow.");
        }
        for (const row of results.filter((row) => row.stage === "lofts"))
          lines.push("Assembly " + row.union + " unions, " + row.difference + " differences, " + row.parts +
            " parts, " + row.built + " lofts built on cache misses, " + row.placements + " placements.");
      } else {
        const measured = results.filter((row) => row.stage === "row");
        const cast = measured[0];
        if (measured.length === 1 && cast?.outcome === "measured" && cast.workload === "cast" &&
          cast.input?.subjects === "person" && cast.input.count === name.split("-")[1] && load?.seed === 307)
          casts.set(name, cast);
        else fail("has no matching measured cast");
        for (const { phase, value } of observations) {
          if (phase.endsWith(".findings") && Array.isArray(value)) lines.push("- " + phase + " " + value.length + " findings.");
          if (phase.endsWith(".timing.observed") && !casts.has(name)) {
            const timing = value as ITiming;
            lines.push("- " + phase + " request " + ms(timing.wallMs) + " ms, compile " + ms(timing.compileMs) +
              " ms, reader " + (timing.readerMs === undefined ? "unavailable" : ms(timing.readerMs) + " ms"));
          }
        }
      }
      if (name.startsWith("people-") || name === "human-stacks") {
        if (!describeCpu(rows<ISlice>("cpu-slices.jsonl"), lines)) fail("has no CPU intervals");
        if (name === "human-stacks") sampledVerified = failures.length === previousFailures;
      }
    } catch (error) {
      fail("invalid capture data");
      lines.push("Could not finish this case. " + String(error));
    }
  }
  const beforeComparison = failures.length;
  if (meshes.has("human-first") && meshes.has("human-stacks")) {
    const first = meshes.get("human-first")!;
    const sampled = meshes.get("human-stacks")!;
    const same = first.digest === sampled.digest && first.vertices === sampled.vertices &&
      first.triangles === sampled.triangles && first.normals === sampled.normals;
    lines.push("", "Same geometry as the timed build " + same + ".");
    if (!same) failures.push("Human geometry differs");
    if (first.inputHash !== sampled.inputHash) failures.push("Human inputs differ");
    if (first.boundaryHash !== sampled.boundaryHash || first.boundaryCount !== sampled.boundaryCount)
      failures.push("Human physical paths differ");
    if (JSON.stringify(first.diagnostics) !== JSON.stringify(sampled.diagnostics))
      failures.push("Human ordered findings differ");
  }
  // A faster mesh with different geometry, paths or ordered findings
  // cannot establish that the sampled construction met its target.
  if (firstUs !== undefined) {
    lines.push("", "### Human construction");
    if (sampledVerified && failures.length === beforeComparison) {
      for (const target of [1000, 250, 100])
        lines.push("Target of " + target + " ms " + (firstUs <= target * 1000 ? "met" : "missed") + ".");
    } else lines.push("Sampled construction unverified or inconsistent. No target verdict.");
  }
  if (run.cases.includes("audit-2") && run.cases.includes("audit-2-fresh"))
    compareAudits(audits, lines, failures);
  const motion = flat.get("flat-motion"), checked = flat.get("flat-checked");
  if (motion && checked) {
    for (const field of ["inputHash", "outputHash"] as const)
      if (motion[field] !== checked[field]) failures.push("flat walk " + field + " differs between requests");
  }
  describeBaselines(casts, lines, failures);
  if (failures.length) lines.push("", "### Incomplete or inconsistent captures", ...failures.map((issue) => "- " + issue));
  return { summary: lines.join("\n") + "\n", failures, started };
}

function describeAudit(name: string, rows: IObservation[], last: IPhase | undefined, result: IAudit, lines: string[]) {
  let parity: string[] | undefined;
  const partial: ICheckpoint[] = [];
  for (const { phase, value: data } of rows) {
    if (phase === "declare.observed") {
      const value = data as { sessions: string; seed: number; count: number; inputHash: string };
      const expected = name === "audit-2" ? "retained" : "fresh";
      if (value.sessions === expected && value.seed === 307 && value.count === 2)
        result.input = value.inputHash;
    }
    if (phase === last?.phase + ".partial.observed") partial.push(data as ICheckpoint);
    if (phase === last?.phase + ".observed") partial.length = 0;
    if (phase === "complete.observed") {
      const value = data as { outputs: Hashes; parity: string[] };
      result.outputs = value.outputs;
      parity = value.parity;
    }
    if (!/\.(compile|reader|read)\.observed$/u.test(phase)) continue;
    const value = data as IRequest;
    const request = phase.slice(0, -".observed".length);
    const errors = value.findings?.errors ?? value.errors;
    if (errors) {
      lines.push("- " + request + " " + errors.length + " errors, " + (value.findings?.warnings.length ?? 0) + " warnings.");
      if (errors.length) lines.push("  - First error " + errors[0]!.path + " " + errors[0]!.reason);
    }
    const work = Object.entries(value.work).filter(([key]) => key.startsWith("walk.") ||
      /^stagingCompilation\.pose\.(execute|reuse)$/u.test(key));
    if (work.length) lines.push("- " + request + " work " + work.map(([key, count]) => key + " × " + count).join(", "));
    const calls = ranked(value.calls).slice(0, 3);
    if (calls.length) lines.push("- " + request + " entries " + calls.map(([key, count]) => key + " × " + count).join(", "));
    if (!request.endsWith(".read")) continue;
    const edit = request.slice(0, -".read".length);
    result.outputs[edit] = value.hash;
    if (value.components) result.components[edit] = value.components;
    if (value.misses?.length) lines.push("- " + request + " misses " + value.misses.join(", "));
    for (const actor of value.metrics ?? []) {
      const { kneePeak, rootPeak } = actor;
      if (kneePeak) lines.push("- " + request + " " + actor.id + " " + kneePeak.joint +
        " peak " + kneePeak.rate + " deg/s at " + kneePeak.second + " s " + kneePeak.side + ".");
      if (rootPeak) lines.push("- " + request + " " + actor.id + " root jump " + actor.rootJump +
        " m at " + rootPeak.second + " s, left " + JSON.stringify(rootPeak.left) +
        " to right " + JSON.stringify(rootPeak.right) + ".");
      if (!value.misses?.length) continue;
      lines.push("  - " + actor.id + " finish error " + actor.finish + " m, root jump " + actor.rootJump +
        " m, maximum knee rate " + actor.maxKneeRate + " deg/s.");
      for (const contact of actor.contacts)
        if (value.misses.some((miss) => miss.startsWith(actor.id + " " + contact.name + " ")))
          lines.push("  - " + actor.id + " " + contact.name + " " + contact.part + " slip " + contact.slip +
            " m, gap " + contact.gap + " m, penetration " + contact.penetration + " m, origin gap " +
            contact.originGap + " m, wrong side " + contact.wrongSide + ", tilt " + contact.tilt + " degrees.");
    }
  }
  const end = partial.at(-1), previous = partial.at(-2);
  if (last && end) {
    lines.push("", "**" + last.phase + " incomplete.** Last checkpoint at " + (end.atUs - last.atUs) / 1000 +
      " ms wall and " + cpu(last, end) + " ms process CPU into the phase.",
      "Cumulative counts at the last checkpoint. Later work is unobserved.");
    if (previous) lines.push("Changes cover the last " + (end.atUs - previous.atUs) / 1000 + " ms.");
    if (end.stack) lines.push("~~~text", end.stack, "~~~");
    for (const [call, count] of ranked(end.calls).slice(0, 8))
      lines.push("- " + call + " × " + count + (previous ? " (+" + (count - (previous.calls[call] ?? 0)) + ")" : ""));
  }
  if (parity) {
    lines.push("", "Audit discrepancies " + parity.length + ".");
    for (const reason of parity) lines.push("- " + category(reason) + " — " + reason);
  }
  return parity;
}

function compareAudits(audits: Map<string, IAudit>, lines: string[], failures: string[]) {
  lines.push("", "### Two-walker audit against fresh sessions");
  const a = audits.get("audit-2"), b = audits.get("audit-2-fresh");
  if (!a?.input || a.input !== b?.input) {
    failures.push("Two-walker audit inputs missing or different");
    lines.push("Cannot compare these captures.");
    return;
  }
  for (const edit of ["original", "distance", "mark", "insert", "reverse"]) {
    const fresh = "fresh." + edit;
    const left = a.outputs?.[edit], right = b.outputs?.[fresh];
    if (!left || !right) {
      failures.push(edit + " missing audit output");
      lines.push("- " + edit + " unverified");
    } else if (left !== right) {
      const message = edit + " differs from fresh";
      failures.push(message);
      const lhs = a.components[edit], rhs = b.components[fresh];
      const changed = lhs && rhs ? Object.keys({ ...lhs, ...rhs }).filter((key) => lhs[key] !== rhs[key]) : [];
      lines.push("- " + message + (changed.length ? " in " + changed.join(", ") : "") + " (" + left + " vs " + right + ")");
    } else lines.push("- " + edit + " matches");
  }
}

function describeCpu(slices: ISlice[], lines: string[]) {
  const members: Counts = Object.create(null), operations: Counts = {}, passes: Counts = {};
  for (const slice of slices) {
    for (const [key, value] of Object.entries(slice.members))
      members[key] = (members[key] ?? 0) + value;
    function add(totals: Counts, parts: Counts) {
      for (const [key, value] of Object.entries(parts)) {
        const label = slice.phase + " | " + key;
        totals[label] = (totals[label] ?? 0) + value;
      }
    }
    add(operations, slice.operations);
    if (slice.phase.endsWith(".compile")) add(passes, slice.passes);
  }
  if (!Object.keys(members).length) return false;
  if (Object.keys(passes).length) {
    lines.push("", "Shared callees belong to the innermost recognized pass. Unclassified samples appear under other.",
      "", "| Request | Motion pass | Exclusive sampled ms |", "| --- | --- | ---: |");
    for (const key of Object.keys(passes).sort(byName)) lines.push("| " + key + " | " + ms(passes[key]!) + " |");
  }
  lines.push("", "| Owner | Sampled self ms |", "| --- | ---: |");
  for (const [key, time] of ranked(members)) lines.push("| " + key + " | " + ms(time) + " |");
  lines.push("", "| Phase | Nearest operation | Exclusive sampled ms |", "| --- | --- | ---: |");
  for (const [key, time] of ranked(operations)) lines.push("| " + key + " | " + ms(time) + " |");
  return true;
}

function describeBaselines(casts: Map<string, ICast>, lines: string[], failures: string[]) {
  const baselines = [...casts].filter(([key]) => key.startsWith("wall-"));
  if (!baselines.length) return;
  lines.push("", "### Walking without sampling or counters",
    "Each request includes compilation and reader preparation in the session that registered its declarations.",
    "", "| Walkers | Request | Full request ms | Compile ms | Reader ms |", "| ---: | --- | ---: | ---: | ---: |");
  for (const [name, cast] of baselines)
    for (const request of ["firstPrepare", "repeatPrepare", "edit", "revert"] as const) {
      const time = cast[request];
      if (typeof time?.wallMs !== "number" || typeof time.compileMs !== "number" || typeof time.readerMs !== "number") {
        failures.push(name + " " + request + " missing timing");
        continue;
      }
      lines.push("| " + [cast.input.count, request, ms(time.wallMs), ms(time.compileMs), ms(time.readerMs)].join(" | ") + " |");
    }
  lines.push("", "| Walkers | Frames | Playback p50 ms | Playback p95 ms | Forward, shuffled and repeated reverse verification ms |",
    "| ---: | ---: | ---: | ---: | ---: |");
  for (const [name, cast] of baselines) {
    const count = cast.input.count;
    const sample = cast.sample;
    if (typeof sample?.frames !== "number" || typeof sample.p50Ms !== "number" ||
      typeof sample.p95Ms !== "number" || typeof cast.verify?.wallMs !== "number")
      failures.push(name + " missing playback timing");
    else lines.push("| " + [count, sample.frames, ms(sample.p50Ms), ms(sample.p95Ms), ms(cast.verify.wallMs)].join(" | ") + " |");
    const sampled = casts.get("people-" + count);
    if (sampled)
      for (const field of ["inputHash", "outputHash", "editHash", "findingsHash"] as const)
        if (!cast[field] || cast[field] !== sampled[field]) failures.push(name + " " + field + " differs from the sampled run");
  }
}
