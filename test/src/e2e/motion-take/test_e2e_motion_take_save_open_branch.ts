import { AutoMovieHostMotionTake } from "@automovie/host";
import type {
  IAutoMovieCompilerMotion,
  IAutoMovieMotionTake,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import { M_AVERAGE } from "../../internal/people/M_AVERAGE";

/**
 * `automovie motion-take` loads a production's authored source natively with
 * the production's own resolution, runs it against the installed motions
 * package and records the identity of its files and packages. Only a separate production
 * folder with a built motions package and real files shows that wiring.
 *
 * Scenarios, in a production folder with a bundled motions install:
 *
 * 1. `save` records the take at the retimed boundary (entry 1, source 0.5 s)
 *    with its provider and its authored files.
 * 2. `open` reopens the saved take with the performer's pose.
 * 3. `branch` keeps the first stand and its timing and replaces the tail from
 *    1 s.
 * 4. A second `save` to the same destination is refused. `open` after an
 *    installed package or an authored file changed still plays the take and
 *    names the change.
 *
 * @todo Waits for `AutoMovieHostMotionTake` to branch a scene that names a staging: a
 *   branch names a performer, its action and further actions. Then the source declares
 *   a staging whose tail differs, and the performance goes.
 */
export async function test_e2e_motion_take_save_open_branch(): Promise<void> {
  const ORIGINAL: string = "authoring/source.ts";
  const BRANCH: string = "authoring/branch.ts";
  const REOPEN: Omit<AutoMovieHostMotionTake.IOpenInput, "root"> = {
    source: ORIGINAL,
    artifact: "saved.json",
  };
  const SAVE: Omit<AutoMovieHostMotionTake.IOpenInput, "root"> = {
    ...REOPEN,
    create: { mode: "save", outputSeconds: 0.25, side: "after" },
  };

  /** Write the production: installed packages, configuration and authoring. */
  async function writeProduction(folder: string): Promise<void> {
    const repo: string = repositoryRoot();
    const modules: string = path.join(folder, "node_modules");
    const motionPackage: string = path.join(modules, "@automovie", "motions");
    const esbuildPackage: string = path.join(modules, "esbuild");
    const authoring: string = path.join(folder, "authoring");
    const source = (branch: boolean): string => [
      'import motions from "@automovie/motions";',
      'import rig from "./rig.json" with { type: "json" };',
      'import { production } from "./identity";',
      'import { timeline } from "@test/timeline";',
      "export default function () {",
      '  const location = { file: "' + (branch ? BRANCH : ORIGINAL) + '", line: 5, column: 1 };',
      "  const template = motions.AutoMovieMotionHumanEveryday.stand;",
      '  const bindings = [{ id: "fixture:stand", version: "1", value: template }];',
      '  const actor = motions.AutoMovieMotionHumanChain.subject("actor");',
      '  const first = actor.play({ id: "first", location, ...template({ hold: 1, sway: 0 }) });',
      branch
        ? '  const tail = { id: "new-tail", location, ...template({ hold: 1, sway: 0.04 }) };'
        : '  const tail = { id: "old-tail", location, ...template({ hold: 1, sway: 0 }) };',
      "  const actions = first.play(tail).actions;",
      "  const declarations = timeline(rig, actions);",
      '  return { production, sequence: "edit", declarations, assets: [], bindings, seeds: [],',
      branch
        ? '    take: "replacement", branch: { artifact: "saved.json", source: "authoring/source.ts", edit: { after: { performer: "actor", action: "first" }, suffix: [{ performer: "actor", actions: actor.play(tail).actions }] } },'
        : '    take: "original",',
      "  };",
      "}",
    ].join("\n");
    await Promise.all(
      [motionPackage, esbuildPackage, authoring].map((directory) =>
        fs.mkdir(directory, { recursive: true }),
      ),
    );
    const installed: NodeJS.Require = createRequire(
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
        logLevel: "silent",
        outfile: path.join(motionPackage, "index.cjs"),
      }),
      fs.writeFile(
        path.join(motionPackage, "package.json"),
        '{"name":"@automovie/motions","version":"0.0.0","main":"index.cjs"}',
      ),
      fs.writeFile(
        path.join(esbuildPackage, "index.cjs"),
        `module.exports = require(${JSON.stringify(installed.resolve("esbuild"))});`,
      ),
      fs.writeFile(
        path.join(esbuildPackage, "package.json"),
        '{"name":"esbuild","main":"index.cjs"}',
      ),
      fs.writeFile(path.join(folder, "package.json"), '{"type":"module"}'),
      fs.writeFile(
        path.join(folder, "tsconfig.json"),
        '{"compilerOptions":{"paths":{"@test/*":["./authoring/*"]}}}',
      ),
      fs.writeFile(
        path.join(authoring, "rig.json"),
        JSON.stringify(M_AVERAGE),
      ),
      fs.writeFile(
        path.join(authoring, "identity.ts"),
        'export const production: string = "unit-production";',
      ),
      fs.writeFile(
        path.join(authoring, "timeline.ts"),
        `export function timeline(rig, actions) {
          const location = { file: "authoring/timeline.ts", line: 1, column: 1 };
          const rotation = { x: 0, y: 0, z: 0, w: 1 };
          const performance = {
            type: "performance", id: "standing", location,
            performers: [{
              id: "actor", location, seed: "standing", actions,
              profile: { proficiency: { type: "level", level: "trained" } },
              source: {
                type: "spawn",
                frame: { position: { x: 0, y: 0, z: 0 }, rotation },
                subject: {
                  type: "human", id: "body", location,
                  parameters: rig.params, massKg: rig.mass,
                },
              },
            }],
          };
          const shot = {
            type: "shot", id: "shot", location, name: null,
            scene: { type: "scene", id: "stage", name: null, location, performance },
            source: {
              start: { type: "second", seconds: 0, location },
              end: { type: "second", seconds: 2, location },
            },
            subjects: [],
            placement: {
              type: "fixed", location,
              frame: { position: { x: 0, y: 1, z: 4 }, rotation },
            },
            solve: { type: "track", location },
            lens: {
              location, focalLength: 50, sensorWidth: 36, sensorHeight: 24,
              shiftX: 0, shiftY: 0, near: 0.1, far: 100,
            },
            focus: { type: "distance", location, metres: 4 },
            exposure: { location, aperture: 4, shutter: 1 / 48, iso: 100, circleOfConfusion: 0.03 },
            clearance: { type: "refuse", location, radius: 0.1 },
            lightSet: null,
          };
          const reference = { type: "reference", target: "shot", id: "shot", location };
          const play = (id, start, duration, playbackRate) => ({
            type: "play", id, location, shot: reference, playbackRate, transition: null,
            trim: { type: "seconds", location, start, duration },
          });
          return [shot, {
            type: "sequence", id: "edit", location, name: "Edit",
            rate: { numerator: 24, denominator: 1 },
            entries: [play("head", 0, 0.5, 2), play("tail", 0.5, 1.5, 1)],
          }];
        }`,
      ),
      fs.writeFile(path.join(authoring, "source.ts"), source(false)),
      fs.writeFile(path.join(authoring, "branch.ts"), source(true)),
    ]);
  }

  const root: string = await fs.mkdtemp(
    path.join(os.tmpdir(), "automovie-take-"),
  );

  /** Reopen the take after one input changed: it plays, and one warning names that input. */
  async function reopenChanged(input: string): Promise<void> {
    const changed: Awaited<ReturnType<typeof AutoMovieHostMotionTake.open>> =
      await AutoMovieHostMotionTake.open({ root, ...REOPEN });
    assert(changed.success);
    assert.deepEqual(
      changed.value.replay.sample.performers.map(({ id }) => id),
      ["actor"],
    );
    const reasons: string[] = (changed.warnings ?? []).map(({ reason }) => reason)
      .filter((reason) => reason.startsWith("take-provenance: "));
    assert.equal(reasons.length, 1, JSON.stringify(reasons));
    assert.ok(
      reasons[0]!.startsWith(
        `take-provenance: ${input} changed since save from `,
      ),
      reasons[0],
    );
  }

  try {
    await writeProduction(root);
    const savedResult: Awaited<
      ReturnType<typeof AutoMovieHostMotionTake.open>
    > = await AutoMovieHostMotionTake.open({ root, ...SAVE });
    assert(savedResult.success);
    const saved: IAutoMovieMotionTake = savedResult.value.take;

    // Saves the take at the retimed boundary with its provider and authored files.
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

    // Reopens the saved take with the performer's pose.
    const reopenedResult: Awaited<
      ReturnType<typeof AutoMovieHostMotionTake.open>
    > = await AutoMovieHostMotionTake.open({ root, ...REOPEN });
    assert(reopenedResult.success);
    const { take, replay }: AutoMovieHostMotionTake.IOpenResult =
      reopenedResult.value;
    assert.equal(take.take, "original");
    assert.equal(replay.sample.filmSecond, take.anchor.sourceSeconds);
    assert.deepEqual(
      replay.sample.performers.map(({ id }) => id),
      ["actor"],
    );
    const actor: IAutoMoviePerformanceReader.ISubject = replay.sample.performers[0]!;
    assert.ok(actor.motion || actor.clinical);

    // Branches a replacement tail while retaining the first stand and its timing.
    const branch: Awaited<ReturnType<typeof AutoMovieHostMotionTake.open>> =
      await AutoMovieHostMotionTake.open({
        root,
        source: BRANCH,
        artifact: "branch.json",
        create: { mode: "branch" },
      });
    assert(branch.success);
    const alternativeResult: Awaited<
      ReturnType<typeof AutoMovieHostMotionTake.open>
    > = await AutoMovieHostMotionTake.open({
      root,
      source: BRANCH,
      artifact: "branch.json",
    });
    assert(alternativeResult.success);
    const alternative: AutoMovieHostMotionTake.IOpenResult =
      alternativeResult.value;
    assert.equal(alternative.take.parent?.path, "saved.json");
    const continuation: IAutoMovieCompilerMotion.IBranch | undefined =
      alternative.replay.continuation;
    assert.ok(continuation);
    assert.ok(Math.abs(continuation.branchStart - 1) <= 1e-12);
    assert.deepEqual(
      continuation.source.actions.map(({ action }) => action),
      ["first", "old-tail"],
    );
    assert.deepEqual(
      continuation.branch.actions.map(({ action }) => action),
      ["first", "new-tail"],
    );
    assert.equal(
      continuation.branch.actions[1]!.entry,
      continuation.branchStart,
    );
    const prefix: ReturnType<typeof continuation.branch.read> = continuation.branch.read(
      { filmSecond: 0.5 },
    );
    const original: ReturnType<typeof continuation.source.read> = continuation.source.read(
      { filmSecond: 0.5 },
    );
    assert.ok(prefix.success && original.success);
    assert.deepEqual(prefix.value, original.value);
    const joined: ReturnType<typeof continuation.branch.read> = continuation.branch.read(
      { filmSecond: 1 },
    );
    assert.ok(joined.success);

    // Refuses a duplicate destination, and names a changed install or source when reopened.
    const installed: string = path.join(
      root,
      "node_modules",
      "@automovie",
      "motions",
      "index.cjs",
    );
    const motions: string = await fs.readFile(installed, "utf8");
    const identity: string = path.join(root, "authoring", "identity.ts");
    const authored: string = await fs.readFile(identity, "utf8");
    await assert.rejects(
      AutoMovieHostMotionTake.open({ root, ...SAVE }),
      /EEXIST/u,
    );
    try {
      await fs.appendFile(installed, "\n// changed install\n");
      await reopenChanged(
        "provenance.providers[npm:@automovie/motions].version",
      );
      await fs.writeFile(installed, motions);
      await fs.appendFile(identity, "\n// changed\n");
      await reopenChanged("provenance.files[authoring/identity.ts].sha256");
    } finally {
      await fs.writeFile(installed, motions);
      await fs.writeFile(identity, authored);
    }
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
