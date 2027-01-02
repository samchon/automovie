import type {
  IAutoMovieStagingGroup,
  IAutoMovieStagingNumber,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { AutoMovieMotionFrame } from "../../AutoMovieMotionFrame";
import { AutoMovieMotionTraversal } from "./AutoMovieMotionTraversal";

const drawn = (key: string, mean: number): IAutoMovieStagingNumber => ({
  type: "drawn",
  law: "even",
  mean,
  deviation: 0.1,
  per: "occurrence",
  key,
});

describe("AutoMovieMotionTraversal — pure declarations and symbolic retiming", (): void => {
  test("source and shared helper obey pure-declaration import and zero-algorithm boundaries", (): void => {
    const files: readonly string[] = [
      path.resolve(__dirname, "AutoMovieMotionTraversal.ts"),
      path.resolve(__dirname, "../../../internal/templates/phaseBody.ts"),
    ];
    for (const file of files) {
      const source: string = fs.readFileSync(file, "utf8");
      const externalImports: string[] = Array.from(
        source.matchAll(/from\s+["']([^"']+)["']/gu),
        (m) => m[1]!,
      ).filter((spec) => !spec.startsWith("."));
      assert.deepEqual(
        externalImports,
        ["@automovie/interface"],
        `${path.basename(file)} must import only @automovie/interface and relative modules`,
      );
      const code: string = source.replace(/\/\*[\s\S]*?\*\//gu, "");
      assert.equal(/\bMath\./u.test(code), false, `${path.basename(file)} must not call Math.*`);
      assert.equal(/\bwhile\s*\(/u.test(code), false, `${path.basename(file)} must not use while loops`);
      assert.equal(/\*\*/u.test(code), false, `${path.basename(file)} must not use **`);
      assert.equal(/Number\.is(?:Finite|NaN)/u.test(code), false, `${path.basename(file)} must not use Number.isFinite/isNaN`);
    }
  });

  test("symbolic duration, distance, rise, sidestep, crouch, bank, width, and clearance pass unchanged without arithmetic", (): void => {
    const dur = drawn("dur", 2.4);
    const dist = drawn("dist", 1.2);
    const rise = drawn("rise", 0.18);
    const sidestep = drawn("side", 0.35);
    const crouch = drawn("crouch", 0.25);
    const bank = drawn("bank", 12);
    const width = drawn("width", 0.18);
    const clearance = drawn("clear", 0.36);

    const tray: IAutoMovieStagingGroup = AutoMovieMotionTraversal.trayCarry({
      id: "tray",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      steps: 4,
      duration: dur,
    });
    assert.deepEqual(tray.phasePose?.duration, dur);
    assert.deepEqual(tray.phasePose?.travel, dist);

    const stair: IAutoMovieStagingGroup = AutoMovieMotionTraversal.stairCarry({
      id: "stair",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      rise,
      steps: 4,
      duration: dur,
    });
    assert.deepEqual(stair.phasePose?.duration, dur);
    assert.deepEqual(stair.phasePose?.travel, dist);
    assert.equal(stair.phasePose?.repeat.count, 4);
    assert.equal(stair.phasePose?.repeat.cycle.length, 2);
    assert.equal(stair.phasePose?.repeat.last?.length, 2);
    assert.deepEqual(stair.phasePose?.repeat.cycle[0]?.elevation, {
      type: "shared",
      id: "@Posture/stairRise",
      number: rise,
    });
    assert.equal(stair.phasePose?.repeat.last?.[0]?.elevation, undefined);

    const pass: IAutoMovieStagingGroup = AutoMovieMotionTraversal.passBy({
      id: "pass",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      sidestep,
      duration: dur,
    });
    assert.deepEqual(pass.phasePose?.duration, dur);
    assert.deepEqual(pass.phasePose?.travel, dist);

    const duck: IAutoMovieStagingGroup = AutoMovieMotionTraversal.duckWalk({
      id: "duck",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      steps: 3,
      duration: dur,
      crouch,
    });
    assert.deepEqual(duck.phasePose?.duration, dur);
    const duckY = duck.phasePose?.repeat.cycle[0]?.keys[0]?.root?.offset?.y;
    assert.ok(duckY && typeof duckY === "object" && duckY.type === "sum");

    const turn: IAutoMovieStagingGroup = AutoMovieMotionTraversal.aboutFace({
      id: "turn",
      from: STAGE_START,
      body: "actor",
      duration: dur,
      stepWidth: width,
    });
    assert.deepEqual(turn.phasePose?.duration, dur);
    assert.equal(turn.phasePose?.repeat.count, 3);

    const bal: IAutoMovieStagingGroup = AutoMovieMotionTraversal.balanceStep({
      id: "bal",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      steps: 4,
      duration: dur,
      bank,
    });
    assert.deepEqual(bal.phasePose?.duration, dur);
    assert.ok(bal.phasePose?.repeat.cycle[0]?.keys[0]?.root?.roll);

    const vault: IAutoMovieStagingGroup = AutoMovieMotionTraversal.vaultStep({
      id: "vault",
      from: STAGE_START,
      body: "actor",
      distance: dist,
      clearance,
      duration: dur,
    });
    assert.deepEqual(vault.phasePose?.duration, dur);
    assert.deepEqual(vault.phasePose?.travel, dist);
    assert.equal(vault.phasePose?.repeat.count, 3);
  });

  test("optional grips, picks, and hand plants wire onto the same act clock without dropping steps", (): void => {
    const leftGrip = {
      a: AutoMovieMotionFrame.on("actor", "leftKnuckles"),
      b: AutoMovieMotionFrame.on("tray", "leftHandle"),
    };
    const rightGrip = {
      a: AutoMovieMotionFrame.on("actor", "rightKnuckles"),
      b: AutoMovieMotionFrame.on("tray", "rightHandle"),
    };
    const trayWithGrips = AutoMovieMotionTraversal.trayCarry({
      id: "serve",
      from: STAGE_START,
      body: "actor",
      distance: 1.0,
      steps: 3,
      duration: 2.0,
      grips: [leftGrip, rightGrip],
    });
    assert.ok(findStatement(trayWithGrips, "way/walks", "group").phasePose !== undefined);
    assert.ok(findStatement(trayWithGrips, "way/grips0", "group"));
    assert.ok(findStatement(trayWithGrips, "way/grips1", "group"));

    const pickInStride = AutoMovieMotionTraversal.stridePick({
      id: "grab",
      from: STAGE_START,
      body: "actor",
      distance: 1.4,
      steps: 3,
      duration: 2.2,
      pick: { grip: rightGrip },
    });
    assert.ok(findStatement(pickInStride, "picked", "instant"));
    assert.ok(findStatement(pickInStride, "way/takes", "group"));

    const vaultWithPlant = AutoMovieMotionTraversal.vaultStep({
      id: "hop",
      from: STAGE_START,
      body: "actor",
      distance: 1.2,
      clearance: 0.35,
      duration: 1.8,
      handPlant: rightGrip,
    });
    assert.ok(findStatement(vaultWithPlant, "planted", "instant"));
    assert.ok(findStatement(vaultWithPlant, "released", "instant"));
    assert.ok(findStatement(vaultWithPlant, "way/plant", "group"));
  });
});
