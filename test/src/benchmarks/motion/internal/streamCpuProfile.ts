import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { close, open, url } from "node:inspector";

import type { summarizeCpuProfile } from "./summarizeCpuProfile.ts";

/** Start the sampler before the first request. The request can block its event loop for minutes. */
export async function streamCpuProfile(
  work: () => Promise<void>,
  sampler: string,
  settings: streamCpuProfile.ISettings,
): Promise<summarizeCpuProfile.ISummary> {
  open(0, "127.0.0.1");
  try {
    const child = fork(sampler, [], { windowsHide: true });
    const exit = once(child, "exit");
    const ready = once(child, "message");
    let summary: summarizeCpuProfile.ISummary | undefined;
    child.on("message", (message: "ready" | summarizeCpuProfile.ISummary) => {
      if (message !== "ready") summary = message;
    });
    try {
      child.send({ ...settings, url: url() });
      const [status] = await Promise.race([ready, exit]);
      assert.equal(status, "ready", "CPU profiler failed to start");
      await work();
    } finally {
      if (child.connected) child.send("stop");
      const [code, signal] = await exit;
      assert.equal(code, 0, "CPU profiler stopped with " + (signal ?? code));
    }
    assert(summary, "Missing CPU profile");
    return summary;
  } finally {
    close();
  }
}

/** Inputs shared by the workload runner and the inspector client. */
export declare namespace streamCpuProfile {
  /** Destination, source maps and workload roots for one workload. */
  export interface ISettings {
    readonly folder: string;
    readonly maps: [string, { map: string }][];
    readonly roots: readonly string[];
  }
}
