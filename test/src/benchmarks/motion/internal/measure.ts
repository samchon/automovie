import type { ITiming } from "./ITiming.ts";

/** Run a stage once and time it. */
export function measure<Value>(run: () => Value): measure.IMeasured<Value> {
  const before: number = performance.now();
  const cpu: NodeJS.CpuUsage = process.cpuUsage();
  const value: Value = run();
  const wallMs: number = performance.now() - before;
  const used: NodeJS.CpuUsage = process.cpuUsage(cpu);
  return { value, timing: { wallMs, cpuMs: (used.user + used.system) / 1000 } };
}

/** The result of {@link measure}. */
export declare namespace measure {
  /** What a stage returned and what it took. */
  export interface IMeasured<Value> {
    /** The stage's own result. */
    readonly value: Value;

    /** Its times. */
    readonly timing: ITiming;
  }
}
