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
import { AutoMovieMotionHousehold } from "./AutoMovieMotionHousehold";

const drawn = (key: string, mean: number): IAutoMovieStagingNumber => ({
  type: "drawn",
  law: "even",
  mean,
  deviation: 0.1,
  per: "occurrence",
  key,
});

describe("AutoMovieMotionHousehold — pure declarations, symbolic retiming, and prop wiring", (): void => {
  test("source obeys pure-declaration import and zero-algorithm boundaries", (): void => {
    const file: string = path.resolve(__dirname, "AutoMovieMotionHousehold.ts");
    const source: string = fs.readFileSync(file, "utf8");
    const externalImports: string[] = Array.from(
      source.matchAll(/from\s+["']([^"']+)["']/gu),
      (m) => m[1]!,
    ).filter((spec) => !spec.startsWith("."));
    assert.deepEqual(externalImports, ["@automovie/interface"]);
    const code: string = source.replace(/\/\*[\s\S]*?\*\//gu, "");
    assert.equal(/\bMath\./u.test(code), false);
    assert.equal(/\bwhile\s*\(/u.test(code), false);
    assert.equal(/\*\*/u.test(code), false);
    assert.equal(/Number\.is(?:Finite|NaN)/u.test(code), false);
  });

  test("cyclic work loops pass period, count, and amplitude symbolically to Posture.groove", (): void => {
    const period = drawn("period", 0.9);
    const amp = drawn("amp", 20);
    const loops: readonly [string, IAutoMovieStagingGroup][] = [
      ["wipe", AutoMovieMotionHousehold.wipeSurface({ id: "wipe", from: STAGE_START, body: "actor", period, count: 3, sweep: amp })],
      ["stir", AutoMovieMotionHousehold.stirVessel({ id: "stir", from: STAGE_START, body: "actor", period, count: 4, radius: amp })],
      ["roll", AutoMovieMotionHousehold.rollDough({ id: "roll", from: STAGE_START, body: "actor", period, count: 3, stroke: amp })],
      ["chop", AutoMovieMotionHousehold.chopBoard({ id: "chop", from: STAGE_START, body: "actor", period, count: 5, lift: amp })],
      ["rake", AutoMovieMotionHousehold.rakeSweep({ id: "rake", from: STAGE_START, body: "actor", period, count: 2, sweep: amp })],
      ["pump", AutoMovieMotionHousehold.handPump({ id: "pump", from: STAGE_START, body: "actor", period, count: 3, stroke: amp })],
    ];
    for (const [name, group] of loops) {
      const cycle = findStatement(group, "way/pass", "cycle");
      assert.equal(cycle.type, "cycle", `${name} must lower to Posture.groove cycle`);
      assert.equal(cycle.until.type, "passes", `${name} must repeat by pass count`);
      assert.ok(
        "prefers" in cycle.period &&
          typeof cycle.period.prefers === "object" &&
          "type" in cycle.period.prefers &&
          cycle.period.prefers.type === "shared",
        `${name} must bind drawn period symbolically without arithmetic`,
      );
    }
  });

  test("handPump drive, drawerReach drawer, tablePass exchange, and highSeat modes wire cleanly on one clock", (): void => {
    const grip = {
      a: AutoMovieMotionFrame.on("actor", "rightKnuckles"),
      b: AutoMovieMotionFrame.on("prop", "handle"),
    };
    const pumped = AutoMovieMotionHousehold.handPump({
      id: "pump",
      from: STAGE_START,
      body: "actor",
      period: 0.8,
      count: 2,
      grip,
      drive: { coordinate: { body: "pumpBody", of: "lever", axis: "pitch" }, low: -25, high: 35 },
    });
    const pumpCycle = findStatement(pumped, "way/pumps/way/pass", "cycle");
    assert.equal(pumpCycle.members.length, 2, "lever drive must share the same groove cycle");
    assert.ok(findStatement(pumped, "way/grips0", "group"));

    const drawer = AutoMovieMotionHousehold.drawerReach({
      id: "drawer",
      from: STAGE_START,
      body: "actor",
      duration: 2.8,
      drawer: {
        grip,
        coordinate: { body: "cabinet", of: "topDrawer", axis: "slide" },
        closed: 0,
        open: 0.32,
      },
    });
    assert.ok(findStatement(drawer, "grasped", "instant"));
    assert.ok(findStatement(drawer, "opened", "instant"));
    assert.ok(findStatement(drawer, "reached", "instant"));
    assert.ok(findStatement(drawer, "closed", "instant"));
    assert.ok(findStatement(drawer, "way/handle", "group"));
    assert.ok(findStatement(drawer, "way/slide", "group"));

    const passed = AutoMovieMotionHousehold.tablePass({
      id: "pass",
      from: STAGE_START,
      giver: "alice",
      receiver: "bob",
      duration: 1.6,
      exchange: {
        giverGrip: grip,
        receiverGrip: {
          a: AutoMovieMotionFrame.on("bob", "rightKnuckles"),
          b: AutoMovieMotionFrame.on("prop", "handle"),
        },
      },
    });
    assert.ok(findStatement(passed, "offered", "instant"));
    assert.ok(findStatement(passed, "taken", "instant"));
    assert.ok(findStatement(passed, "way/giver", "group").phasePose !== undefined);
    assert.ok(findStatement(passed, "way/receiver", "group").phasePose !== undefined);
    assert.ok(findStatement(passed, "way/passes", "group"));

    const mount = AutoMovieMotionHousehold.highSeat({
      id: "mount",
      from: STAGE_START,
      body: "actor",
      mode: "mount",
      duration: 1.5,
    });
    assert.equal(mount.phasePose?.repeat.count, 1);
    const dismount = AutoMovieMotionHousehold.highSeat({
      id: "dismount",
      from: STAGE_START,
      body: "actor",
      mode: "dismountWalk",
      duration: 2.4,
      distance: 1.1,
      steps: 3,
    });
    assert.equal(dismount.phasePose?.repeat.count, 4);
    assert.equal(dismount.phasePose?.travel, 1.1);
  });
});
