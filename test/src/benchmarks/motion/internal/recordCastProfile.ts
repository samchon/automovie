import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { close, open, url } from "node:inspector";

import type { summarizeCpuProfile } from "./summarizeCpuProfile.ts";

/** Start the sampler before the first request. The cast can block its event loop for minutes. */
export async function recordCastProfile(
  work: () => Promise<void>,
  sampler: string,
  settings: recordCastProfile.ISettings,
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
      assert.equal(status, "ready", "Cast profiler failed to start");
      await work();
    } finally {
      if (child.connected) child.send("stop");
      const [code, signal] = await exit;
      assert.equal(code, 0, "Cast profiler stopped with " + (signal ?? code));
    }
    assert(summary, "Missing cast profile");
    return summary;
  } finally {
    close();
  }
}

/** Inputs shared by the cast runner and the inspector client. */
export declare namespace recordCastProfile {
  /** Destination, source maps and workload roots for one cast size. */
  export interface ISettings {
    readonly folder: string;
    readonly maps: [string, { map: string }][];
    readonly roots: readonly string[];
  }
}
