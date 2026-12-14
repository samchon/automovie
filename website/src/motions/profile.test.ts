import { FILM_FPS } from "@automovie/gallery";
import type { IPlaygroundComposition } from "@automovie/gallery";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import path from "node:path";

import { test } from "vitest";

import { bundleProfileWorker, runProfile } from "../../build/profileRun.mjs";
import type { IProfileJob } from "../../build/profileServe";
import type { IProfileRow } from "../../build/profileTypes.mjs";
import { MotionUsage } from "./MotionUsage";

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
