const assert = require("node:assert/strict");
const { execFileSync, spawn } = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const { createInterface } = require("node:readline");
const { parseArgs } = require("node:util");

const plans = {
  humans: [["--actors", "1,10,100,300"]],
  office: [[]],
  "office-40": [[]],
  "selective-set-down": [[]],
  monkey: [[]],
  "staged-crowd": [
    ["--actors", "100,300", "--density", "sparse", "--representation", "both"],
    ["--actors", "100,300", "--density", "dense", "--representation", "instanced"],
  ],
  formations: [["--actors", "100,300"]],
  contact: [[]],
  wardrobe: [[]],
};
const defaultWorkloads = "humans,office,office-40,selective-set-down,monkey,staged-crowd";
const benchmark = path.join(__dirname, "run.cjs");
const head = path.resolve(__dirname, "../../..");

function record(fields) {
  process.stdout.write(JSON.stringify(fields) + "\n");
}

function revision(cwd) {
  return execFileSync("git", ["rev-parse", "--verify", "HEAD"], {
    cwd, encoding: "utf8", windowsHide: true,
  }).trim();
}

async function run(arm, workload, args, seed, repeat) {
  const trial = { arm: arm.name, revision: arm.revision, workload, args, seed, repeat };
  record({ type: "start", ...trial });
  const child = spawn(process.execPath, [benchmark, "--workload", workload, "--seed", seed, ...args], {
    env: { ...process.env, AUTOMOVIE_BENCHMARK_SOURCE_ROOT: arm.cwd },
    stdio: ["ignore", "pipe", "inherit"],
    windowsHide: true,
  });
  const exit = new Promise((resolve) => {
    child.once("error", (error) => resolve({ error: error.message }));
    child.once("close", (code, signal) => resolve({ code, signal }));
  });
  const observed = [];
  for await (const line of createInterface({ input: child.stdout, crlfDelay: Infinity })) {
    let result;
    try {
      result = JSON.parse(line);
    } catch {
      record({ type: "console", ...trial, line });
      continue;
    }
    record({ type: "observation", ...trial, result });
    if (["result", "formation-witness", "contact-refusal"].includes(result?.stage))
      observed.push(result);
  }
  const status = await exit;
  record({ type: "exit", ...trial, ...status });
  return { arm: arm.name, repeat, observed, ok: status.code === 0 && observed.some(({ stage }) => stage === "result") };
}

function rowKey({ stage, count, representation, groupMaterial, job }) {
  return JSON.stringify({ stage, count, representation, groupMaterial, job });
}

function compare(workload, args, trials) {
  const rows = new Map();
  for (const { arm, repeat, observed } of trials)
    for (const result of observed) {
      const key = rowKey(result);
      const row = rows.get(key) ?? { base: [], head: [] };
      row[arm].push({ repeat, ...result });
      rows.set(key, row);
    }
  for (const [key, row] of rows) {
    const inputStatus = parity(row, "inputHash");
    const outputStatus = parity(row, "outputHash");
    const cueStatus = parity(row, "cueHash");
    const fidelityStatus = parity(row, "fidelityHash");
    // A timing comparison needs the same workload input. Exact output
    // differences remain visible even when each arm meets its assertions.
    record({
      type: "comparison", workload, args, row: JSON.parse(key),
      inputStatus, outputStatus, cueStatus, fidelityStatus,
      variants: row,
      deltas: inputStatus === "equal" && outputStatus === "equal" &&
        [cueStatus, fidelityStatus].every((status) => status === "equal" || status === "unreported")
        ? pairedTimes(row) : [],
    });
  }
}

function parity(row, key) {
  const values = [...row.base, ...row.head].map((result) => result[key]);
  if (values.every((value) => value === undefined)) return "unreported";
  if (!row.base.length || !row.head.length || values.some((value) => value === undefined))
    return "incomplete";
  return new Set(values).size === 1 ? "equal" : "different";
}

function pairedTimes({ base, head }) {
  const metrics = ["wallMs", "cpuMs", "p50Ms", "p95Ms", "p99Ms"];
  return base.flatMap((previous) => {
    const current = head.find(({ repeat }) => repeat === previous.repeat);
    if (current === undefined) return [];
    const stages = [];
    for (const [stage, before] of Object.entries(previous)) {
      const after = current[stage];
      if (before === null || after === null || typeof before !== "object" || typeof after !== "object")
        continue;
      const changes = Object.fromEntries(metrics
        .filter((metric) => Number.isFinite(before[metric]) && Number.isFinite(after[metric]))
        .map((metric) => [metric, after[metric] - before[metric]]));
      if (Object.keys(changes).length) stages.push({ stage, changes });
    }
    return [{ repeat: previous.repeat, stages }];
  });
}

async function main() {
  const { values } = parseArgs({ options: {
    base: { type: "string" },
    workloads: { type: "string", default: defaultWorkloads },
    seed: { type: "string", default: "307" },
    repeat: { type: "string", default: "2" },
    "owner-counts": { type: "boolean", default: false },
  } });
  assert.ok(values.base, "Specify the installed checkout of the baseline with --base");
  const base = path.resolve(values.base);
  assert.notEqual(base, head, "Benchmark arms need distinct checkouts");
  const workloads = values.workloads.split(",");
  for (const workload of workloads)
    assert.ok(Object.hasOwn(plans, workload), `Unknown comparison workload ${workload}`);
  const count = Number(values.repeat);
  assert.ok(Number.isInteger(count) && count > 0, "Expected a positive repeat count");
  const arms = [{ name: "base", cwd: base }, { name: "head", cwd: head }].map((arm) =>
    ({ ...arm, revision: revision(arm.cwd) }),
  );
  record({
    type: "environment", arms, node: process.version, v8: process.versions.v8,
    platform: os.platform(), osRelease: os.release(), arch: os.arch(),
    cpu: os.cpus()[0]?.model, parallelism: os.availableParallelism(),
    githubRun: process.env.GITHUB_RUN_ID, githubAttempt: process.env.GITHUB_RUN_ATTEMPT,
  });
  let succeeded = true;
  for (const workload of workloads)
    for (const args of plans[workload]) {
      const trials = [];
      for (let repeat = 1; repeat <= count; ++repeat) {
        const order = repeat % 2 === 1 ? arms : [...arms].reverse();
        for (const arm of order)
          trials.push(await run(arm, workload, args, values.seed, repeat));
      }
      compare(workload, args, trials);
      succeeded &&= trials.every(({ ok }) => ok);
      if (values["owner-counts"] && ["office", "office-40", "selective-set-down", "monkey"].includes(workload))
        for (const arm of arms) {
          const diagnostic = await run(arm, workload, [...args, "--owner-counts"], values.seed, 0);
          succeeded &&= diagnostic.ok;
        }
    }
  record({ type: "complete", succeeded });
  if (!succeeded) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
