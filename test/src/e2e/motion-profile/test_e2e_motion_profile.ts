import { FILM_FPS, type IPlaygroundComposition } from "@automovie/gallery";
import assert from "node:assert/strict";
import { execFileSync, spawnSync, type SpawnSyncReturns } from "node:child_process";
import path from "node:path";

import { bundleProfileWorker, runProfile } from "../../../../website/build/profileRun.mts";
import type { IProfileJob } from "../../../../website/build/profileServe";
import type { IProfileRow } from "../../../../website/build/profileTypes.mts";
import { MotionUsage } from "../../../../website/src/motions/MotionUsage";
import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** Exercise Node's TypeScript entry points and the worker's message protocol. */
export async function test_e2e_motion_profile(): Promise<void> {
  const root: string = path.join(repositoryRoot(), "website", "build");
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
    performers: seated.performers.map((performer: IPlaygroundComposition.IPerformer): IPlaygroundComposition.IPerformer => ({
      ...performer,
      actions: performer.actions.filter((action: IPlaygroundComposition.IAction): boolean => action.name !== "seatedTransitionsSit"),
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
    { ...single, total: 2 },
    { ...shift, total: 2, index: 1 },
  ]);
  assert.equal(grouped.status, 1);
  assert.ok(grouped.stdout.includes("base base (1)"));
  assert.equal(report([single, single]).status, 1);
}
