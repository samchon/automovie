import { writeSync } from "node:fs";
import { type Profiler, Session } from "node:inspector/promises";
import { Script } from "node:vm";

import type { BakeMessage, IBakeTask } from "./bakeSerial";

const execute: Script = new Script("take()");

/**
 * Interrupt synchronous work at the take deadline. A timer in this process
 * cannot run while the solve blocks. Keep only the final sampling window in
 * the report and leave process failures to the launcher's independent timer.
 */
export async function profileBakeTake<T>(
  id: string,
  budget: number,
  take: () => T,
): Promise<T> {
  const session: Session = new Session();
  session.connect();
  try {
    await session.post("Profiler.enable");
    await session.post("Profiler.setSamplingInterval", { interval: 1000 });
    await session.post("Profiler.start");
    const start: number = performance.now();
    try {
      return execute.runInNewContext({ take }, { timeout: budget });
    } finally {
      const elapsed: number = performance.now() - start;
      const { profile } = await session.post("Profiler.stop");
      if (elapsed >= budget - Math.min(5000, budget / 4))
        writeSync(2, formatBakeProfile(id, Math.min(20000, budget / 4), profile));
    }
  } finally {
    session.disconnect();
  }
}

/** Count each function at most once per sample, including recursive calls. */
export function formatBakeProfile(
  id: string,
  windowMs: number,
  profile: Profiler.Profile,
): string {
  const samples: number[] = profile.samples ?? [];
  const deltas: number[] = profile.timeDeltas ?? [];
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  const parent = new Map<number, Profiler.ProfileNode>();
  for (const node of profile.nodes)
    for (const child of node.children ?? []) parent.set(child, node);
  const self = new Map<string, number>();
  const inclusive = new Map<string, number>();
  const names = new Map<number, string>();
  function frame(node: Profiler.ProfileNode): string {
    const known = names.get(node.id);
    if (known !== undefined) return known;
    const f = node.callFrame;
    const file = f.url.replace(/^.*?[\\/](packages|gallery|website)[\\/]/, "$1/");
    const name = `${f.functionName || "(anonymous)"} ${file}:${f.lineNumber + 1}`;
    names.set(node.id, name);
    return name;
  }
  // A V8 node identifies one call path, even when several paths end in
  // the same function. Preserve newest-first insertion order for tied counts.
  const hits = new Map<Profiler.ProfileNode, number>();
  let total: number = 0;
  let micros: number = 0;
  for (let i = samples.length - 1; i >= 0 && micros < windowMs * 1000; --i) {
    micros += deltas[i] ?? 1000;
    const leaf = byId.get(samples[i]!);
    if (!leaf) continue;
    ++total;
    hits.set(leaf, (hits.get(leaf) ?? 0) + 1);
  }
  for (const [leaf, count] of hits) {
    const key = frame(leaf);
    self.set(key, (self.get(key) ?? 0) + count);
    const seen = new Set<string>();
    for (let node: Profiler.ProfileNode | undefined = leaf; node; node = parent.get(node.id))
      seen.add(frame(node));
    for (const name of seen) inclusive.set(name, (inclusive.get(name) ?? 0) + count);
  }
  function top(counts: Map<string, number>): string {
    return [...counts]
      .filter(([key]) => !key.startsWith("(root)") && !key.startsWith("(program)"))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([key, n]) => "    " + ((100 * n) / total).toFixed(1).padStart(5) + "% " + key)
      .join("\n");
  }
  return (
    `  profile of ${id}, last ${(micros / 1e6).toFixed(1)} s, ${total} samples\n` +
      `  self:\n${top(self)}\n  inclusive:\n${top(inclusive)}\n`
  );
}

/** Run a single synchronous take between the two stage notifications. */
export function serveBake<Job extends IBakeTask>(
  budget: number,
  compute: (job: Job, encoding: () => void) => string | null | undefined,
): void {
  function send(message: BakeMessage): void {
    process.send!(message, (error: Error | null) => {
      if (error) {
        console.error(error);
        process.exitCode = 1;
        if (process.connected) process.disconnect();
      }
    });
  }
  process.on("message", async (job: Job): Promise<void> => {
    const key: string = job.key;
    send({ type: "stage", key, stage: "computing", profile: true });
    try {
      const verdict = await profileBakeTake(job.id, budget, () =>
        compute(job, () => send({ type: "stage", key, stage: "encoding" })),
      );
      send({ type: "complete", key, heap: process.memoryUsage().heapUsed, verdict });
    } catch (error) {
      send({
        type: (error as NodeJS.ErrnoException | null)?.code === "ERR_SCRIPT_EXECUTION_TIMEOUT"
          ? "timeout" : "failed",
        key,
        message: error instanceof Error ? error.stack ?? error.message : String(error),
      });
    }
  });
}
