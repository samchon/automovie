import { FILM_FPS } from "@automovie/gallery";
import type { IPlaygroundComposition } from "@automovie/gallery";
import type { IAutoMoviePreparationHost } from "@automovie/interface";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import path from "node:path";

import { test } from "vitest";

import { type IProfileObserver, profilePlacements } from "../../build/profilePlacements";
import { bundleProfileWorker, interruptedProfile, runProfile } from "../../build/profileRun.mjs";
import type { IProfileJob } from "../../build/profileServe";
import type { IProfileCheckpoint, IProfileResult, IProfileRow } from "../../build/profileTypes.mjs";
import { MotionUsage } from "./MotionUsage";

test("placement totals count nested intervals once and preserve the checkpoint prefix", (): void => {
  const checkpoints: IProfileCheckpoint[] = [];
  const { observe, completed }: IProfileObserver = profilePlacements(
    (event: IProfileCheckpoint): number => checkpoints.push(event),
  );
  const outer: IAutoMoviePreparationHost.IAction = { type: "action", performer: "a", act: "carry" };
  const inner: IAutoMoviePreparationHost.IAction = { type: "action", performer: "b", act: "hold" };
  observe(outer);
  observe(inner);
  observe({ ...inner, milliseconds: 9 });
  observe({ ...outer, milliseconds: 10 });
  observe(inner);
  observe({ ...inner, milliseconds: 4 });
  assert.equal(checkpoints[0]!.placement, "a.carry");
  assert.equal(checkpoints[0]!.completed.count, 0);
  assert.equal(completed.count, 2);
  assert.equal(completed.elapsedMs, 14);
  assert.equal(completed.longest?.act, "carry");
});

test("a placement checkpoint leaves the case and stage clocks intact on timeout", (): void => {
  const row: IProfileResult = interruptedProfile(
    new Error("deadline", { cause: "timeout" }), 10, 130,
    { stage: "preparation", enteredMs: 20 },
    { placement: "a.carry", observedMs: 80, completed: { count: 3, elapsedMs: 17 } },
  );
  assert.equal(row.status, "timeout");
  assert.equal(row.elapsedMs, 120);
  assert.equal(row.stoppedIn, "preparation");
  assert.equal(row.stageElapsedMs, 110);
  assert.equal(row.lastObserved?.placement, "a.carry");
  assert.equal(row.lastObserved?.ageMs, 50);
  assert.equal(row.placements?.count, 3);
  const failed: IProfileResult = interruptedProfile(new Error("exit"), 10, 15, undefined, undefined);
  assert.equal(failed.status, "error");
  assert.equal(failed.lastObserved, undefined);
});

/** Run real workers and check that CI distinguishes slow, refused, missing and duplicate rows. */
test("a motion worker reports a take and the summary rejects slow, refused, missing or duplicate results", async (): Promise<void> => {
  const root: string = path.resolve(__dirname, "../../build");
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
  ], { encoding: "utf8" });
  const rows: IProfileRow[] = output.trim().split(/\r?\n/).map((line: string): IProfileRow => JSON.parse(line));
  assert.equal(rows.length, 7);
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
  const entities: IProfileRow[] = rows.filter((item) => item.id.startsWith("entity:"));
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
    return spawnSync(process.execPath, [
      "--experimental-strip-types", path.join(root, "profileReport.mts"), "--profiles", "-",
    ], {
      env,
      encoding: "utf8",
      input: rows.map((item: IProfileRow): string => JSON.stringify(item)).join("\n"),
    });
  }
  // A shift that starts standing has no seat to leave, so its preparation refuses the base.
  const { objects: _chair, ...seated }: IPlaygroundComposition = MotionUsage.trial("shift")!.composition;
  const standing: IPlaygroundComposition = {
    ...seated,
    performers: seated.performers.map((performer) => ({
      ...performer,
      actions: performer.actions.filter((action): boolean => action.name !== "seatedTransitionsSit"),
    })),
  };
  const job: IProfileJob = { id: "trial:standing-shift", motions: ["shift"], fps: FILM_FPS, composition: standing };
  const source: string = await bundleProfileWorker({
    stdin: {
      contents: `import { serveProfile } from "./profileServe";\nserveProfile([${JSON.stringify(job)}]);\n`,
      resolveDir: root,
      loader: "ts",
    },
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
    ...[5000, 5010, 20].map((preparationMs, index): IProfileRow => ({
      ...single, total: 4, id: "trial:" + index, index, timing: { ...row.timing!, preparationMs },
    })),
    { ...shift, total: 4, index: 3 },
  ]);
  assert.equal(grouped.status, 1);
  assert.ok(grouped.stdout.includes("| trial | measured | 3 | 5000.00 | 5010.00 | 5010.00 | 2 |"));
  assert.ok(grouped.stdout.includes("base base (1)"));
  const cost: SpawnSyncReturns<string> = report([
    { ...single, total: 4, placements: undefined, timing: { ...row.timing, preparationMs: 100, samplingMs: 100, durationSeconds: 10 } },
    { ...single, total: 4, index: 1, id: "trial:late", status: "slow", timing: { ...row.timing, preparationMs: 1400, samplingMs: 100, packingMs: 900, durationSeconds: 1 } },
    { ...shift, total: 4, index: 2, elapsedMs: 2200 },
    { ...single, total: 4, index: 3, id: "trial:timeout", status: "timeout", timing: null, elapsedMs: 120000,
      lastObserved: { placement: "a.carry", ageMs: 123 } },
  ]);
  assert.equal(cost.status, 1);
  assert.ok(cost.stdout.includes("Completed preparation 1.50 s, top 2 took 1.50 s"));
  assert.ok(cost.stdout.includes("exceeded their film durations by 0.50 s"));
  assert.ok(cost.stdout.includes("Refused takes consumed 2.20 s. Timed-out takes consumed 120.00 s."));
  assert.ok(cost.stdout.includes("last observed a.carry 123.0 ms earlier"));
  assert.equal(report([{ ...single, status: "slow" }]).status, 1);
  assert.equal(report([{ ...single, total: 2 }]).status, 1);
  assert.equal(report([single, single]).status, 1);
  const missing: SpawnSyncReturns<string> = report([
    { ...single, total: 3, status: "missing", timing: null, motions: [], gap: "planned-scene" },
    { ...single, total: 3, index: 1, id: "missing:unstaged", motions: ["unstaged"], status: "missing", timing: null, gap: "unstaged-law" },
    { ...single, total: 3, index: 2, id: "missing:unbound", motions: ["unbound"], status: "missing", timing: null, gap: "fixture" },
  ]);
  assert.equal(missing.status, 1);
  assert.ok(missing.stdout.includes("Scenes without takes 1. Motion names without fixtures 2."));
  assert.ok(missing.stdout.includes("Planned scenes 1. Entity laws without standalone takes 1. Other motion fixtures needed 1."));
});
