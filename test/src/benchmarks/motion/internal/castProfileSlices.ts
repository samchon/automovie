import assert from "node:assert/strict";
import type { Profiler } from "node:inspector/promises";

import { summarizeCpuProfile } from "./summarizeCpuProfile.ts";

interface IPhase {
  readonly phase: string;
  readonly atUs: number;
}

/** Attribute each sample to its phase and keep independent trees for the final totals. */
export function castProfileSlices(roots: readonly string[]) {
  const nodes: Profiler.ProfileNode[] = [];
  const samples: number[] = [];
  const timeDeltas: number[] = [];
  let startTime: number | undefined;
  let endTime = 0;
  return {
    add(profile: Profiler.Profile, phases: readonly IPhase[]) {
      const { samples: ids = [], timeDeltas: deltas = [] } = profile;
      assert.equal(ids.length, deltas.length, "Missing CPU sample durations");
      startTime ??= profile.startTime;
      endTime = profile.endTime;
      // Each Profiler.start allocates its own node ids, including those of callers.
      const remap = new Map(profile.nodes.map(({ id }, i) => [id, nodes.length + i + 1]));
      function key(id: number): number {
        const value = remap.get(id);
        assert(value !== undefined, "Unknown CPU profile node " + id);
        return value;
      }
      for (const node of profile.nodes)
        nodes.push({ ...node, id: key(node.id), children: node.children?.map(key) });
      const groups = new Map<string, { samples: number[]; timeDeltas: number[] }>();
      // On the Linux runner V8 and process.hrtime use CLOCK_MONOTONIC.
      let at = profile.startTime;
      let index = -1;
      for (const [i, id] of ids.entries()) {
        const us = deltas[i]!;
        at += us;
        while (index + 1 < phases.length && phases[index + 1]!.atUs <= at) ++index;
        while (index >= 0 && phases[index]!.atUs > at) --index;
        const phase = phases[index]?.phase ?? "startup";
        let group = groups.get(phase);
        if (!group) {
          group = { samples: [], timeDeltas: [] };
          groups.set(phase, group);
        }
        group.samples.push(id);
        group.timeDeltas.push(us);
        samples.push(key(id));
        timeDeltas.push(us);
      }
      return [...groups].map(([phase, group]) => ({
        phase, samples: group.samples.length,
        ...summarizeCpuProfile({ ...profile, ...group }, roots),
      }));
    },
    summary() {
      assert(startTime !== undefined && samples.length, "No cast CPU samples");
      return summarizeCpuProfile({ nodes, samples, timeDeltas, startTime, endTime }, roots);
    },
  };
}
