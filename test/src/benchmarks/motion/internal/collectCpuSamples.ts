import assert from "node:assert/strict";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import type { Profiler } from "node:inspector/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

import { splitCpuSamples } from "./splitCpuSamples.ts";
import { locateSource } from "./locateSource.ts";
import type { streamCpuProfile } from "./streamCpuProfile.ts";

// A separate inspector client can interrupt a synchronous JavaScript solve.
process.once("message", (settings: streamCpuProfile.ISettings & { url: string }) => {
  capture(settings).catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
    if (process.connected) process.disconnect();
  });
});

async function capture({ url, folder, maps, roots }: streamCpuProfile.ISettings & { url: string }): Promise<void> {
  const locate = locateSource(new Map(maps));
  const slices = splitCpuSamples(roots);
  const socket = new WebSocket(url);
  const done = new AbortController();
  process.once("message", () => done.abort());
  process.once("disconnect", () => done.abort());
  let id = 0;
  // Only one command is outstanding. Ignore unsolicited inspector notifications.
  async function post(method: string, params?: object): Promise<{ profile?: Profiler.Profile }> {
    return new Promise((resolve, reject) => {
      socket.onmessage = ({ data }) => {
        const response = JSON.parse(data);
        if (response.id !== id) return;
        if (response.error) reject(new Error(response.error.message));
        else resolve(response.result);
      };
      socket.onclose = () => reject(new Error("Inspector disconnected during " + method));
      socket.send(JSON.stringify({ id: ++id, method, params }));
    });
  }
  try {
    await new Promise((resolve, reject) => {
      socket.onopen = resolve;
      socket.onerror = () => reject(new Error("Cannot attach CPU profiler"));
    });
    await post("Profiler.enable");
    await post("Profiler.setSamplingInterval", { interval: 250 });
    await post("Profiler.start");
    process.send!("ready");
    for (let index = 0; ; ++index) {
      try {
        await delay(10000, undefined, { signal: done.signal });
      } catch (error) {
        if (!done.signal.aborted) throw error;
      }
      const { profile } = await post("Profiler.stop");
      assert(profile);
      const last = done.signal.aborted;
      if (!last) await post("Profiler.start");
      const file = "cpu-" + index + ".cpuprofile";
      const filePath = path.join(folder, file);
      for (const { callFrame } of profile.nodes) {
        const { url, line } = locate(callFrame.url, callFrame.lineNumber, callFrame.columnNumber);
        callFrame.url = url;
        callFrame.lineNumber = line;
      }
      writeFileSync(filePath, JSON.stringify(profile));
      const phases = readFileSync(path.join(folder, "phases.jsonl"), "utf8")
        .split("\n").slice(0, -1).map((line) => JSON.parse(line));
      for (const row of slices.add(profile, phases))
        appendFileSync(path.join(folder, "cpu-slices.jsonl"), JSON.stringify({ file, ...row }) + "\n");
      if (last) break;
    }
    process.send!(slices.summary());
  } finally {
    socket.close();
    if (process.connected) process.disconnect();
  }
}
