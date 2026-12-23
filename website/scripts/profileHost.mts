import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type * as ProfileRun from "../src/motions/profile/profileRun.mjs";
import type { IProfileRow } from "../src/motions/profile/profileTypes.mjs";

/** Exercise the CLI, profile messages and report exit codes using the website's dependencies. */
async function main(): Promise<void> {
  const root: string = path.dirname(process.argv[1]!);
  const modules: string = path.join(root, "../src/motions/profile");
  const output: string = execFileSync(process.execPath, [
    "--experimental-strip-types",
    path.join(root, "profile.mts"),
    "--case",
    "scene:entity-bird-walk:0",
    "--case",
    "fixture:treadWater",
    "--case",
    "trial:treadWater",
    "--case",
    "trial:shift",
    "--case",
    "entity:AutoMovieMotionFixture.conveyor",
    "--case",
    "entity:AutoMovieMotionFrog.hop",
    "--case",
    "scene:chariot:0",
    "--case",
    "compiler:bounce",
    "--case",
    "compiler:pause",
  ], { encoding: "utf8" });
  const rows: IProfileRow[] = output.trim().split(/\r?\n/).map((line: string): IProfileRow => JSON.parse(line));
  assert.equal(rows.length, 9);
  for (const [id, motions] of [
    ["compiler:bounce", ["AutoMovieCompilerMotion.author.program"]],
    ["compiler:pause", ["AutoMovieCompilerMotion.author.prepare"]],
  ] as const) {
    const study: IProfileRow | undefined = rows.find((item: IProfileRow): boolean => item.id === id);
    assert.ok(study, id);
    assert.deepEqual(study.motions, motions);
    assert.ok(study.timing, study.reason);
    assert.ok(study.timing.durationSeconds > 0 && study.timing.frames > 1);
    assert.equal(study.timing.packingMs, null);
  }
  const seatedShift: IProfileRow = rows.find((item: IProfileRow): boolean => item.id === "trial:shift")!;
  assert.ok(seatedShift.timing, seatedShift.reason);
  assert.ok(seatedShift.status === "measured" || seatedShift.status === "slow");
  const row: IProfileRow = rows.find((item: IProfileRow): boolean => item.id === "scene:entity-bird-walk:0")!;
  const fixture: IProfileRow = rows.find((item: IProfileRow): boolean => item.id === "fixture:treadWater")!;
  assert.ok(fixture.timing, fixture.reason);
  assert.equal(fixture.actionCount, 2);
  const trial: IProfileRow = rows.find((item: IProfileRow): boolean => item.id === "trial:treadWater")!;
  assert.ok(fixture.compositionDigest);
  assert.notEqual(trial.compositionDigest, fixture.compositionDigest);
  assert.ok(trial.timing, trial.reason);
  const chariot: IProfileRow = rows.find((item: IProfileRow): boolean => item.id === "scene:chariot:0")!;
  assert.ok(chariot.timing, chariot.reason);
  assert.ok(chariot.timing.frames > 1);
  assert.ok(chariot.status === "measured" || chariot.status === "slow");
  const entities: IProfileRow[] = rows.filter((item: IProfileRow): boolean => item.id.startsWith("entity:"));
  assert.equal(entities.length, 2);
  for (const law of entities) {
    assert.ok(law.timing, law.reason);
    assert.ok(law.timing.frames > 1);
    assert.equal(law.timing.packingMs, null);
    assert.equal(law.fps, row.fps);
    assert.deepEqual(law.motions, [law.id.slice("entity:".length)]);
  }
  assert.equal(row.id, "scene:entity-bird-walk:0");
  assert.ok(row.timing, row.reason);
  assert.ok(row.timing.frames > 1);
  assert.ok(row.motions.some((name: string): boolean => name.startsWith("AutoMovieMotion")));
  assert.ok(row.status === "measured" || row.status === "slow");

  function report(rows: IProfileRow[]): SpawnSyncReturns<string> {
    const env: NodeJS.ProcessEnv = { ...process.env };
    delete env.GITHUB_STEP_SUMMARY;
    const result: SpawnSyncReturns<string> = spawnSync(process.execPath, [
      "--experimental-strip-types", path.join(root, "profileReport.mts"), "--profiles", "-",
    ], {
      env,
      encoding: "utf8",
      input: rows.map((item: IProfileRow): string => JSON.stringify(item)).join("\n"),
    });
    if (result.error) throw result.error;
    assert.equal(result.signal, null, result.stderr);
    return result;
  }
  const { bundleProfile, runProfile }: typeof ProfileRun = await import(
    pathToFileURL(path.join(modules, "profileRun.mts")).href
  );
  // Both a synchronous stall and a crash must leave the next case runnable.
  const interrupted: IProfileRow[] = [];
  await runProfile(`
    process.send(["stall", "crash", "done"].map(id => ({id, motions: []})));
    process.on("message", index => {
      process.send({stage:"preparation", enteredMs:Number(process.hrtime.bigint()) / 1e6});
      if (index === 0) for (;;) {}
      if (index === 1) process.exit(7);
      process.send({status:"refused", reason:"fixture", timing:null, elapsedMs:0});
    });
  `, { shard: 0, shards: 1, timeoutMs: 2000 },
  (line: string): number => interrupted.push(JSON.parse(line)));
  assert.deepEqual(interrupted.map((value) => [value.id, value.status]), [
    ["stall", "timeout"], ["crash", "error"], ["done", "refused"],
  ]);
  assert.equal(interrupted[0]!.stoppedIn, "preparation");
  assert.ok(interrupted[0]!.stageElapsedMs! >= 0);
  const source: string = await bundleProfile({
    entryPoints: [path.join(modules, "profileStandingShift.ts")],
  });
  const lines: string[] = [];
  await runProfile(source, { shard: 0, shards: 1, timeoutMs: 120000 }, (line: string): number => lines.push(line));
  assert.equal(lines.length, 1);
  const shift: IProfileRow = JSON.parse(lines[0]!);
  assert.equal(shift.status, "refused", shift.reason);
  assert.equal(shift.stoppedIn, "preparation");
  assert.ok(shift.stageElapsedMs! >= 0);
  assert.equal(shift.refusal?.kind, "base");
  assert.equal(shift.refusal?.act, "shift");
  assert.ok(shift.placements?.count);
  assert.ok(shift.refusal?.fix);
  const single: IProfileRow = { ...row, index: 0, total: 1, status: "measured" };
  const complete: SpawnSyncReturns<string> = report([single]);
  assert.equal(complete.status, 0, complete.stderr);
  assert.ok(complete.stdout.includes("1/1 results"));
  assert.ok(complete.stdout.includes(row.id));
  assert.ok(complete.stdout.includes(`| scene | measured | 1 | ${row.timing.preparationMs.toFixed(2)} |`));
  const grouped: SpawnSyncReturns<string> = report([
    { ...single, total: 2 },
    { ...shift, total: 2, index: 1 },
  ]);
  assert.equal(grouped.status, 1, grouped.stderr);
  assert.ok(grouped.stdout.includes("base $.performers[].actions[] (1)"), grouped.stderr || grouped.stdout);
  const duplicate: SpawnSyncReturns<string> = report([single, single]);
  assert.equal(duplicate.status, 1, duplicate.stderr);
  assert.match(duplicate.stderr, /Duplicate profile/);
}

main().catch((error: unknown): void => {
  console.error(error);
  process.exitCode = 1;
});
