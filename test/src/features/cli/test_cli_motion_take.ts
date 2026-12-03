import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionTake,
} from "@automovie/interface";
import { AutoMovieCliMotionTake } from "automovie";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { humanFixture } from "../internal/fixtures/humanFixture";
import { repositoryRoot } from "../internal/repositoryRoot";

/**
 * Exercise the package host from a separate production with a stored body.
 *
 * Scenarios:
 *
 * 1. A native authored source imports a production-local TypeScript alias and an
 *    extensionless sibling. Saving at an exact retimed boundary measures both
 *    files, records the named stand provider and resolves the second occurrence
 *    at source second 0.5.
 * 2. Reopening verifies the original and reports the performer's pose. A new take
 *    replaces the second stand while retaining the first and its timing.
 * 3. A duplicate destination is refused. A changed lockfile or original source
 *    file invalidates the saved artifact when reopened.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the isolated production, native source resolution, versioned provider, retimed anchor, continuation and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public CLI host with production-resolved esbuild and an independently bundled Motion SDK. The stored body and authored source files exercise real timeline and continuation owners without a render or generated project.
 * @evidence contracts/development/testing.md#independent-expectations The first half-second runs at twice speed, so output 0.25 belongs to occurrence 1 at source 0.5. The original and replacement each hold for one second, making 1 the seam and retaining the authored first action ID.
 */
export async function test_cli_motion_take(): Promise<void> {
  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-take-"),
  );
  try {
    const repo: string = repositoryRoot();
    const modules: string = path.join(root, "node_modules");
    const motionPackage: string = path.join(modules, "@automovie", "motions");
    const enginePackage: string = path.join(modules, "@automovie", "engine");
    const esbuildPackage: string = path.join(modules, "esbuild");
    const authoring: string = path.join(root, "authoring");
    const lockfile: string = path.join(root, "pnpm-lock.yaml");
    const lockContents: string = "lockfileVersion: '9.0'\n";
    const performer: Omit<IAutoMovieMotionHumanPerformer, "body"> = {
      subject: "actor",
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
    const standProvider: readonly string[] = [
      "  const template = motions.AutoMovieMotionHumanEveryday.stand;",
      '  const bindings = [{ id: "fixture:stand", version: "1", value: template }];',
    ];
    await Promise.all(
      [motionPackage, enginePackage, esbuildPackage, authoring].map((folder) =>
        fs.mkdir(folder, { recursive: true }),
      ),
    );
    const useEsbuild: NodeJS.Require = createRequire(
      path.join(repo, "test", "package.json"),
    );
    await Promise.all([
      build({
        entryPoints: [
          path.join(repo, "packages", "motions", "src", "index.ts"),
        ],
        bundle: true,
        platform: "node",
        format: "cjs",
        outfile: path.join(motionPackage, "index.cjs"),
      }),
      fs.writeFile(
        path.join(motionPackage, "package.json"),
        '{"name":"@automovie/motions","version":"0.0.0","main":"index.cjs"}',
      ),
      fs.writeFile(
        path.join(enginePackage, "package.json"),
        '{"name":"@automovie/engine","version":"0.0.0"}',
      ),
      fs.writeFile(
        path.join(esbuildPackage, "index.cjs"),
        `module.exports = require(${JSON.stringify(useEsbuild.resolve("esbuild"))});`,
      ),
      fs.writeFile(
        path.join(esbuildPackage, "package.json"),
        '{"name":"esbuild","main":"index.cjs"}',
      ),
      fs.writeFile(path.join(root, "package.json"), '{"type":"module"}'),
      fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "packages: []\n"),
      fs.writeFile(lockfile, lockContents),
      fs.writeFile(
        path.join(root, "tsconfig.json"),
        '{"compilerOptions":{"paths":{"@test/*":["./authoring/*"]}}}',
      ),
      fs.writeFile(
        path.join(authoring, "rig.json"),
        JSON.stringify(await humanFixture("m-average")),
      ),
      fs.writeFile(
        path.join(authoring, "identity.ts"),
        'export const production: string = "unit-production";',
      ),
      fs.writeFile(
        path.join(authoring, "timeline.ts"),
        [
          'const shot = { id: "shot", name: null, scene: "stage", camera: "wide", cameraMotion: null, duration: 2, performances: [], objectMotions: [] };',
          "export const shots = [shot];",
          'export const edit = { sequence: { id: "edit", name: "Edit" }, fps: 24,',
          "  entries: [",
          "    { shot: shot.id, trim: { start: 0, duration: 0.5 }, playbackRate: 2, transition: null },",
          "    { shot: shot.id, trim: { start: 0.5, duration: 1.5 }, transition: null },",
          '  ], pacing: "Hold the view.", continuity: "Keep the source time.",',
          "};",
        ].join("\n"),
      ),
      fs.writeFile(
        path.join(authoring, "source.ts"),
        [
          'import motions from "@automovie/motions";',
          'import rig from "./rig.json" with { type: "json" };',
          'import { production } from "./identity";',
          'import { edit, shots } from "@test/timeline";',
          "export function createMotionTakeSource() {",
          ...standProvider,
          "  const body = motions.AutoMovieMotionHumanBody.create(rig.skeleton, rig.profile, rig.anthropometry);",
          '  const actor = motions.AutoMovieMotionHumanChain.subject("actor");',
          "  const stand = (anchor: string) => actor.play({",
          '    name: "stand", template,',
          "    params: { hold: 1, sway: 0 }, anchor,",
          "  }).node;",
          '  return { production, take: "original", edit, shots, assets: [], bindings, seeds: [], human: { shot: {',
          `    seed: "standing", performers: [{ ...${JSON.stringify(performer)}, body }],`,
          '    composition: { type: "sequence", parts: [stand("first"), stand("old-tail")] },',
          "  } } };",
          "}",
        ].join("\n"),
      ),
      fs.writeFile(
        path.join(authoring, "branch.ts"),
        [
          'import motions from "@automovie/motions";',
          'import { production } from "./identity";',
          'import { edit, shots } from "@test/timeline";',
          "export function createMotionTakeSource() {",
          ...standProvider,
          '  const suffix = motions.AutoMovieMotionHumanChain.subject("actor").play({',
          '    name: "stand", template,',
          '    params: { hold: 1, sway: 0.04 }, anchor: "new-tail",',
          "  }).node;",
          '  return { production, take: "replacement", edit, shots, assets: [], bindings, seeds: [], human: {},',
          '    branch: { artifact: "saved.json", source: "authoring/source.ts", retainedParts: 1, suffix },',
          "  };",
          "}",
        ].join("\n"),
      ),
    ]);

    const original: string = "authoring/source.ts";
    const save: readonly string[] = ["save", original, "saved.json", "0.25"];
    const saved: IAutoMovieMotionTake = JSON.parse(
      await AutoMovieCliMotionTake.run({ root, args: save }),
    );
    assert.equal(saved.anchor.entry, 1);
    assert.ok(Math.abs(saved.anchor.sourceSeconds - 0.5) <= 1e-12);
    assert.deepEqual(
      saved.provenance.providers.find(({ id }) => id === "fixture:stand"),
      { id: "fixture:stand", version: "1" },
    );
    assert.deepEqual(
      saved.provenance.files.map((file) => file.path),
      [
        "authoring/identity.ts",
        "authoring/rig.json",
        "authoring/source.ts",
        "authoring/timeline.ts",
        "tsconfig.json",
      ],
    );
    const reopening: readonly string[] = ["open", original, "saved.json"];
    const reopened: { take: IAutoMovieMotionTake; poses: object } = JSON.parse(
      await AutoMovieCliMotionTake.run({ root, args: reopening }),
    );
    assert.equal(reopened.take.take, "original");
    assert.deepEqual(Object.keys(reopened.poses), ["actor"]);

    const branch: string = "authoring/branch.ts";
    await AutoMovieCliMotionTake.run({
      root,
      args: ["branch", branch, "branch.json"],
    });
    const alternative: AutoMovieCliMotionTake.IOpenResult =
      await AutoMovieCliMotionTake.open({
        root,
        source: branch,
        artifact: "branch.json",
      });
    assert.equal(alternative.take.parent?.path, "saved.json");
    assert.ok(Math.abs(alternative.replay.branchStart! - 1) <= 1e-12);
    assert.deepEqual(
      alternative.replay
        .performanceAt(0.5)
        .segments("actor")
        .map((segment) => segment.id),
      ["first", "old-tail"],
    );
    assert.deepEqual(
      alternative.replay
        .performanceAt(1)
        .segments("actor")
        .map((segment) => segment.id),
      ["first", "new-tail"],
    );

    await assert.rejects(
      AutoMovieCliMotionTake.run({ root, args: save }),
      /EEXIST/u,
    );
    await fs.appendFile(lockfile, "# changed install\n");
    await assert.rejects(
      AutoMovieCliMotionTake.run({ root, args: reopening }),
      /take-provenance: installed dependency changed .*install:pnpm-lock/u,
    );
    await fs.writeFile(lockfile, lockContents);
    await fs.appendFile(path.join(authoring, "identity.ts"), "\n// changed\n");
    await assert.rejects(
      AutoMovieCliMotionTake.run({ root, args: reopening }),
      /take-provenance: files\[authoring\/identity\.ts\]\.sha256 changed since save/u,
    );
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
