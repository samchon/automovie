import { Session } from "node:inspector/promises";

import { profileLines } from "./profileLines";

/** The profiler session, connected on the first profiled scenario. */
let session: Session | undefined;

/** Whether a scenario is being profiled now. */
let profiling: boolean = false;

/**
 * Run one scenario under V8's sampling CPU profiler and print where its time
 * went (`profileLines`). The scenario's result or error passes through
 * unchanged. Nothing is written but the console. A scenario started while
 * another is profiled runs unprofiled, inside the other's profile.
 *
 * @param name The scenario's name, printed with its profile.
 * @param run The scenario.
 * @returns What the scenario returns.
 */
export async function profileScenario(
  name: string,
  run: () => unknown,
): Promise<unknown> {
  if (profiling) return run();
  profiling = true;
  try {
    return await profiled(name, run);
  } finally {
    profiling = false;
  }
}

/** `profileScenario` with no profile running yet. */
async function profiled(name: string, run: () => unknown): Promise<unknown> {
  if (session === undefined) {
    session = new Session();
    session.connect();
    await session.post("Profiler.enable");
    await session.post("Profiler.setSamplingInterval", { interval: 1000 });
  }
  await session.post("Profiler.start");
  const wall: number = performance.now();
  const cpu: NodeJS.CpuUsage = process.cpuUsage();
  try {
    return await run();
  } finally {
    const used: NodeJS.CpuUsage = process.cpuUsage(cpu);
    const elapsed: number = performance.now() - wall;
    const { profile } = await session.post("Profiler.stop");
    for (const line of profileLines(
      name,
      elapsed,
      (used.user + used.system) / 1000,
      profile,
    ))
      console.log(line);
  }
}
