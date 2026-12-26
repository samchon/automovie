import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { manifest } from "../../src/showcase/catalog/manifest.ts";

/** Count a study once, in the first review group that asks for it. */
export const waves = new Map([[5, 1], [32, 3], [100, 7], [166, 6]]);
export const runId = process.env.GITHUB_RUN_ID ?? "local";
export const runNumber = Number(process.env.GITHUB_RUN_NUMBER ?? "1");
export const revision = process.env.MOTION_REVISION ?? process.env.GITHUB_SHA ?? "local";

export type State = "passed" | "failed" | "blocked";

/** Keep the pilot first. Give every later wave a slot before repeating one. */
export function schedule(run: number) {
  assert.ok(Number.isSafeInteger(run) && run > 0, "Invalid workflow run number");
  const tasks: { wave: number; index: number; count: number }[] = [];
  for (let round = 0; round < Math.max(...waves.values()); ++round) {
    for (const [wave, count] of waves) {
      if (round >= count) continue;
      const index = ((run - 1) % count + round) % count + 1;
      tasks.push({ wave, index, count });
    }
  }
  return tasks;
}

export function select(wave: number, shard?: string): string[] {
  const count = waves.get(wave);
  assert.ok(count, "Choose a cumulative wave of 5, 32, 100 or 166.");
  const cumulative = manifest.filter((entry) => entry.wave <= wave);
  assert.equal(cumulative.length, wave);
  if (!shard) return cumulative.map(({ id }) => id);
  const match = /^([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(shard);
  assert.ok(match && Number(match[2]) === count && Number(match[1]) <= count,
    "Choose a one-based shard with the configured count for this wave.");
  return cumulative.filter((entry) => entry.wave === wave)
    .filter((_, ordinal) => ordinal % count === Number(match[1]) - 1)
    .map(({ id }) => id);
}

export function summary(ids: readonly string[], results: ReadonlyMap<string, State>) {
  return {
    passed: ids.filter((id) => results.get(id) === "passed"),
    failed: ids.filter((id) => results.get(id) === "failed"),
    blocked: ids.filter((id) => results.get(id) === "blocked"),
    unexecuted: ids.filter((id) => !results.has(id)),
  };
}

interface IFile {
  readonly name: string;
  readonly text: string;
}

export function files(directory: string): IFile[] {
  const output: IFile[] = [];
  for (const item of fs.readdirSync(directory, { withFileTypes: true })) {
    const source = path.join(directory, item.name);
    if (item.isDirectory()) output.push(...files(source));
    else if (item.name.endsWith(".jsonl"))
      output.push({ name: item.name, text: fs.readFileSync(source, "utf8") });
  }
  return output;
}

/** A retry supersedes its own shard only. Never combine missing cases with an older attempt. */
export function reconcile(wave: number, input: readonly IFile[]) {
  const order = schedule(runNumber);
  const expected = new Map<string, { wave: number; shard: string; ids: string[] }>();
  for (const [limit, count] of waves) {
    if (limit > wave) break;
    for (let index = 1; index <= count; ++index) {
      const shard = index + "/" + count;
      expected.set("wave-" + limit + "-" + index + ".jsonl", {
        wave: limit, shard, ids: select(limit, shard),
      });
    }
  }
  const problems: string[] = [];
  const results = new Map<string, State>();
  for (const { name } of input) if (!expected.has(name)) problems.push("Unexpected file " + name);
  for (const [name, selection] of expected) {
    const candidates = input.filter((file) => file.name === name);
    if (!candidates.length) {
      problems.push("Missing file " + name);
      continue;
    }
    try {
      const attempts = candidates.map(({ text }) => {
        const rows = text.trim().split(/\r?\n/);
        const header = JSON.parse(rows.shift()!);
        assert.equal(header.phase, "selection", "Missing selection record");
        assert.equal(header.runId, runId, "Another run");
        assert.equal(header.revision, revision, "Another revision");
        assert.equal(header.runNumber, runNumber, "Another workflow run number");
        assert.deepEqual(header.schedule, order, "Another shard schedule");
        assert.ok(Number.isSafeInteger(header.attempt) && header.attempt > 0, "Invalid attempt");
        return { header, rows };
      }).sort((a, b) => b.header.attempt - a.header.attempt);
      const { header, rows } = attempts[0]!;
      assert.notEqual(header.attempt, attempts[1]?.header.attempt, "Duplicate attempt");
      assert.equal(header.mode, "playback", "Expected playback");
      assert.equal(header.wave, selection.wave, "Wrong wave");
      assert.equal(header.shard, selection.shard, "Wrong shard");
      assert.deepEqual(header.ids, selection.ids, "Wrong membership");
      let active: string | undefined;
      let completed = 0;
      const sequence = [
        "compiled", "bound", "seek", "playing native frames", "placed",
        "loads", "replayed", "closed", "complete",
      ];
      let progress = 0;
      let done = false;
      for (const line of rows) {
        const record = JSON.parse(line);
        assert.ok(!done, "Unexpected record after summary");
        assert.notEqual(record.phase, "selection", "Duplicate selection");
        if (record.phase === "starting") {
          assert.ok(!active && record.id === selection.ids[completed] && !results.has(record.id),
            "Unexpected or duplicate start " + record.id);
          active = record.id;
          progress = 0;
          results.set(record.id, "blocked");
        } else if (record.phase === "case") {
          assert.ok(active && record.id === active, "Unstarted or duplicate case " + record.id);
          assert.ok(["passed", "blocked", "failed"].includes(record.state), "Unknown case state");
          if (record.state === "passed") {
            assert.equal(progress, sequence.length, "Missing playback phase " + sequence[progress]);
            assert.ok(record.code === 0 && record.timedOut === false && record.lastPhase === "complete",
              "A passing case must exit normally");
          }
          results.set(record.id, record.state);
          ++completed;
          active = undefined;
        } else if (record.phase === "summary") {
          assert.ok(!active && completed === selection.ids.length, "Premature summary");
          assert.equal(record.mode, "playback");
          assert.equal(record.wave, selection.wave);
          assert.equal(record.shard, selection.shard);
          assert.equal(record.selected, completed, "Wrong number of cases");
          const observed = summary(selection.ids, results);
          assert.deepEqual(record.playback, observed, "Summary differs from individual cases");
          assert.equal(record.passed, observed.passed.length === completed, "Wrong summary result");
          done = true;
        } else {
          assert.ok(active && (record.id === undefined || record.id === active), "Orphaned worker message");
          if (record.phase === sequence[progress]) {
            if (record.phase === "complete") assert.equal(record.result?.state, "passed");
            if (record.phase === "placed") assert.ok(record.count > 0);
            ++progress;
          }
        }
      }
      if (!done) problems.push("Interrupted shard " + name);
    } catch (error) {
      problems.push(name + " " + (error instanceof Error ? error.message : String(error)));
    }
  }
  const cumulative = [...waves.keys()].filter((limit) => limit <= wave).map((limit) =>
    ({ wave: limit, ...summary(select(limit), results) }));
  const { passed } = cumulative.at(-1)!;
  return {
    runId, runNumber, revision, schedule: order, cumulative, problems,
    success: problems.length === 0 && passed.length === wave,
  };
}
