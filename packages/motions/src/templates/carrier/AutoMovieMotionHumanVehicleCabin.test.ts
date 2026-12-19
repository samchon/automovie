import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanVehicleCabin } from "./AutoMovieMotionHumanVehicleCabin";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";

const SITE = (entity: string, site: string) => ({ type: "site" as const, entity, site });

const CABIN = {
  seat: { site: SITE("car", "seat") },
  feet: { left: SITE("car", "leftPedal"), right: SITE("car", "rightPedal") },
  primaryHand: "left" as const,
  approach: 0.2,
  scan: 0.2,
  stroke: 0.2,
  recover: 0.2,
};

/** drive refuses a cabin whose car and controls are not staged. */
test("vehicle cabin drive refuses an unstaged car cabin", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleCabin.drive(
    fixture.context({
      ...CABIN,
      wheel: SITE("car", "wheel"),
      mirror: { type: "root", entity: "car" },
      selector: { target: SITE("car", "selector"), angle: 20 },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** pilot refuses an aircraft cabin whose yoke, instrument and throttle are not staged. */
test("vehicle cabin pilot refuses an unstaged aircraft cabin", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleCabin.pilot(
    fixture.context({
      ...CABIN,
      yoke: SITE("aircraft", "yoke"),
      instrument: { type: "root", entity: "aircraft" },
      throttle: { target: SITE("aircraft", "throttle"), angle: 15 },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
