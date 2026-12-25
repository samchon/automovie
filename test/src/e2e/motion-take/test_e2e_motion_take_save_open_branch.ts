import { AutoMovieHostMotionTake } from "@automovie/host";
import type {
  IAutoMovieMotionTake,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import { build } from "esbuild";
import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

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
 * 2. `open` reopens the saved take with the ball where its staging holds it.
 * 3. `branch` goes on from the saved second: the original lets the ball fall,
 *    and the branch holds it to the end.
 * 4. A second `save` to the same destination is refused. `open` after an
 *    installed package or an authored file changed still plays the take and
 *    names the change.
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
      'import { stage, timeline } from "@test/timeline";',
      "export default function () {",
      '  const location = { file: "' + (branch ? BRANCH : ORIGINAL) + '", line: 5, column: 1 };',
      "  const template = motions.AutoMovieMotionContact.hold;",
      '  const bindings = [{ id: "fixture:hold", version: "1", value: template }];',
      '  const at = (value) => ({ type: "held", value });',
      "  const holds = (lasts) => template({",
      '    id: "holds", location, from: { type: "instant", id: "start" }, lasts,',
      '    a: { type: "world" }, b: { type: "body", body: "ball" },',
      "    hold: { x: at(0), y: at(rig.height), z: at(0), turnX: at(0), turnY: at(0), turnZ: at(0) },",
      "    stance: { bearings: [], balanced: [], root: null, named: [], joints: [], free: [] },",
      "  });",
      "  const declarations = timeline(rig, holds(1));",
      '  return { production, sequence: "edit", declarations, assets: [], bindings, seeds: [],',
      branch
        ? '    take: "replacement", branch: { artifact: "saved.json", source: "authoring/source.ts", staging: stage(rig, holds(null), 1.5, false) },'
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
        JSON.stringify({
          height: HEIGHT,
          links: [
            {
              id: "ball",
              solids: [],
              mass: {
                mass: 0.4,
                centre: { x: 0, y: 0, z: 0 },
                moments: { x: 0.002, y: 0.002, z: 0.002 },
                products: { x: 0, y: 0, z: 0 },
              },
            },
          ],
        }),
      ),
      fs.writeFile(
        path.join(authoring, "identity.ts"),
        'export const production: string = "unit-production";',
      ),
      fs.writeFile(
        path.join(authoring, "timeline.ts"),
        `const location = { file: "authoring/timeline.ts", line: 1, column: 1 };
        const rotation = { x: 0, y: 0, z: 0, w: 1 };
        export function stage(rig, act, seconds, isFirst) {
          return {
            type: "staging", id: isFirst ? "falls" : "stays", location,
            tolerance: { distance: ${TOLERANCE}, angle: 0.1, time: 0.001 },
            gravity: { x: 0, y: -${GRAVITY}, z: 0 }, clearance: null,
            end: { type: "instant", id: "stop" },
            bodies: [{
              id: "ball", location,
              rig: { type: "rig", id: "ball", location, links: rig.links },
              ...(isFirst
                ? { start: { in: { type: "world" }, place: { position: { x: 0, y: rig.height, z: 0 }, rotation } } }
                : {}),
            }],
            statements: [
              { type: "instant", id: "start", location, at: { type: "second", second: 0 } },
              { type: "instant", id: "stop", location, at: { type: "second", second: seconds } },
              act,
            ],
          };
        }
        export function timeline(rig, act) {
          const shot = {
            type: "shot", id: "shot", location, name: null,
            scene: { type: "scene", id: "stage", name: null, location, staging: stage(rig, act, 2, true), environment: null },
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

  /**
   * Reopen the take after one input changed: it plays, and two warnings name that input. This
   * process loaded it before, and the take was saved with it.
   */
  async function reopenChanged(loaded: string, input: string): Promise<void> {
    const changed: Awaited<ReturnType<typeof AutoMovieHostMotionTake.open>> =
      await AutoMovieHostMotionTake.open({ root, ...REOPEN });
    assert(changed.success);
    assert.equal(changed.value.replay.staged?.sample.bodies.length, 1);
    const reasons: string[] = (changed.warnings ?? []).map(({ reason }) => reason)
      .filter((reason) => reason.startsWith("take-provenance: "));
    assert.equal(reasons.length, 2, JSON.stringify(reasons));
    assert.equal(
      reasons[0],
      `take-provenance: ${loaded}; reopen in a fresh process`,
    );
    assert.ok(
      reasons[1]!.startsWith(
        `take-provenance: ${input} changed since save from `,
      ),
      reasons[1],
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
      saved.provenance.providers.find(({ id }) => id === "fixture:hold"),
      { id: "fixture:hold", version: "1" },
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

    // Reopens the saved take with the ball in its place.
    const reopenedResult: Awaited<
      ReturnType<typeof AutoMovieHostMotionTake.open>
    > = await AutoMovieHostMotionTake.open({ root, ...REOPEN });
    assert(reopenedResult.success);
    const { take, replay }: AutoMovieHostMotionTake.IOpenResult =
      reopenedResult.value;
    assert.equal(take.take, "original");
    assert.ok(replay.staged);
    const [body] = replay.staged.sample.bodies;
    assert.ok(body?.type === "present");
    assert.ok(Math.abs(body.frames[1]! - HEIGHT) <= TOLERANCE);

    // Goes on from the saved second with another tail, and the original keeps its own.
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
    const { restaged } = alternative.replay;
    assert.ok(restaged, JSON.stringify(alternativeResult.warnings));
    // The original lets go after one second, half a second after the saved one.
    const fallen: number = HEIGHT - GRAVITY / 2;
    for (const [motion, second, height] of [
      [replay.staged.motion, 0.5, HEIGHT],
      [replay.staged.motion, 2, fallen],
      [restaged.motion, 0, HEIGHT],
      [restaged.motion, 1.5, HEIGHT],
    ] as const)
      assert.ok(
        Math.abs(heightAt(motion, second) - height) <= TOLERANCE,
        `${heightAt(motion, second)} m at ${second} s`,
      );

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
        "installed dependency changed in this process at npm:@automovie/motions",
        "provenance.providers[npm:@automovie/motions].version",
      );
      await fs.writeFile(installed, motions);
      await fs.appendFile(identity, "\n// changed\n");
      await reopenChanged(
        "source changed in this process at authoring/identity.ts",
        "provenance.files[authoring/identity.ts].sha256",
      );
    } finally {
      await fs.writeFile(installed, motions);
      await fs.writeFile(identity, authored);
    }
  } finally {
    await fs.rm(root, { recursive: true });
  }
}

/** Metres above the floor at which the ball is held. */
const HEIGHT: number = 10;

/** Metres per second squared at which it falls. */
const GRAVITY: number = 9.81;

/** The error of a place that the staging counts as met, metres. */
const TOLERANCE: number = 0.001;

function heightAt(motion: IAutoMovieStagedMotion, second: number): number {
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert(reader.success);
  const [body] = reader.value.read({ second }).bodies;
  assert(body?.type === "present");
  return body.frames[1]!;
}
