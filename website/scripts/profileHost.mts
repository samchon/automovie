// Exercise the profile's command, its messages and its report.
//
//   node --experimental-strip-types website/scripts/profileHost.mts
//
// The runner is held against invented cases: one that is measured, one refused,
// one that stalls and one that crashes. The command itself runs one case of each
// kind it lists, whichever stands first.
import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";

import type * as ProfileRun from "../src/motions/profile/profileRun.mjs";
import type { IProfileCase, IProfileRow } from "../src/motions/profile/profileTypes.mjs";

/** Exercise the CLI, profile messages and report exit codes using the website's dependencies. */
async function main(): Promise<void> {
  const root: string = path.dirname(process.argv[1]!);
  const modules: string = path.join(root, "../src/motions/profile");
  function command(args: readonly string[]): string {
    return execFileSync(process.execPath, [
      "--experimental-strip-types", path.join(root, "profile.mts"), ...args,
    ], { encoding: "utf8", maxBuffer: 1 << 28 });
  }
  const listed: IProfileCase[] = JSON.parse(command(["--list"]));
  const chosen: IProfileCase[] = ["scene:", "entity:", "compiler:"].map((kind: string): IProfileCase => {
    const first: IProfileCase | undefined = listed.find(({ id, missing }: IProfileCase): boolean =>
      id.startsWith(kind) && missing === undefined);
    assert.ok(first, `the profile lists no ${kind} case`);
    return first;
  });
  const rows: IProfileRow[] = command(chosen.flatMap(({ id }: IProfileCase): string[] => ["--case", id]))
    .trim().split(/\r?\n/).map((line: string): IProfileRow => JSON.parse(line));
  assert.deepEqual(rows.map(({ id }: IProfileRow): string => id).sort(), chosen.map(({ id }: IProfileCase): string => id).sort());
  for (const item of rows) {
    const source: IProfileCase = chosen.find(({ id }: IProfileCase): boolean => id === item.id)!;
    assert.deepEqual(item.motions, source.motions);
    assert.ok(item.timing, item.reason);
    assert.ok(item.status === "measured" || item.status === "slow");
    assert.ok(item.timing.durationSeconds > 0 && item.timing.frames > 1);
    // Only a take of a composition is packed and carries its digest.
    assert.equal(item.timing.packingMs === null, item.compositionDigest === undefined);
    assert.equal(item.digest === undefined, item.compositionDigest === undefined);
  }
  const row: IProfileRow = rows.find(({ compositionDigest }: IProfileRow): boolean => compositionDigest !== undefined)!;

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
    entryPoints: [path.join(modules, "profileInvented.ts")],
  });
  const lines: string[] = [];
  await runProfile(source, { shard: 0, shards: 1, timeoutMs: 120000 }, (line: string): number => lines.push(line));
  assert.equal(lines.length, 2);
  const [measured, refused]: IProfileRow[] = lines.map((line: string): IProfileRow => JSON.parse(line));
  assert.ok(measured && refused);
  assert.ok(measured.timing, measured.reason);
  assert.equal(measured.timing.durationSeconds, 0.5);
  assert.equal(measured.timing.frames, 0.5 * measured.fps! + 1);
  assert.equal(measured.timing.packingMs, null);
  assert.equal(refused.status, "refused", refused.reason);
  assert.equal(refused.stoppedIn, "preparation");
  assert.ok(refused.stageElapsedMs! >= 0);
  assert.deepEqual(
    [refused.refusal?.kind, refused.refusal?.performer, refused.refusal?.act],
    ["base", "invented", "whirl"],
  );
  assert.ok(refused.refusal?.fix);
  const single: IProfileRow = { ...row, index: 0, total: 1, status: "measured" };
  const complete: SpawnSyncReturns<string> = report([single]);
  assert.equal(complete.status, 0, complete.stderr);
  assert.ok(complete.stdout.includes("1/1 results"));
  assert.ok(complete.stdout.includes(row.id));
  assert.ok(complete.stdout.includes(`| scene | measured | 1 | ${row.timing!.preparationMs.toFixed(2)} |`));
  const grouped: SpawnSyncReturns<string> = report([
    { ...single, total: 2 },
    { ...refused, total: 2, index: 1 },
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
