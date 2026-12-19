import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanVehicleRiding } from "./AutoMovieMotionHumanVehicleRiding";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../internal/test/motions/readMotionFinding";

const SITE = (entity: string, site: string) => ({ type: "site" as const, entity, site });
const FEET = (entity: string, left: string, right: string) => ({
  left: SITE(entity, left),
  right: SITE(entity, right),
});
const GLIDE = {
  duration: 0.8,
  approach: 0.2,
  feet: FEET("deck", "leftFoot", "rightFoot"),
  grips: FEET("deck", "leftGrip", "rightGrip"),
  pull: { toward: { type: "root", entity: "boat" }, newtons: 120 },
};

/** bikeTransfer refuses a bicycle whose saddle and line are not staged. */
test("vehicle riding bikeTransfer refuses an unstaged bicycle mount", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.bikeTransfer(
    fixture.context({
      on: "bike",
      mode: "mount",
      line: { x: 0, z: 0, heading: 0 },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** rollerSkate refuses runners that are not staged under the feet. */
test("vehicle riding rollerSkate refuses unstaged skate runners", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.rollerSkate(
    fixture.context({
      leftPush: 0.2,
      rightPush: 0.2,
      coast: 0.2,
      feet: FEET("skates", "leftRunner", "rightRunner"),
      path: [{ x: 0, y: 0, z: 1 }],
      speed: 2,
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** unicycle refuses a saddle and pedals that are not staged. */
test("vehicle riding unicycle refuses an unstaged unicycle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.unicycle(
    fixture.context({
      duration: 0.8,
      site: SITE("unicycle", "saddle"),
      pedals: FEET("unicycle", "leftPedal", "rightPedal"),
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** windsurf refuses a board whose deck and boom are not staged. */
test("vehicle riding windsurf refuses an unstaged windsurf board", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.windsurf(
    fixture.context(GLIDE as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** kitesurf refuses a board whose deck and bar are not staged. */
test("vehicle riding kitesurf refuses an unstaged kiteboard", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.kitesurf(
    fixture.context(GLIDE as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** waterSki refuses skis and a tow handle that are not staged. */
test("vehicle riding waterSki refuses unstaged skis", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.waterSki(
    fixture.context(GLIDE as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** rideElephant refuses a saddle site that is not staged on an elephant. */
test("vehicle riding rideElephant refuses an unstaged elephant saddle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.rideElephant(
    fixture.context({
      duration: 0.8,
      site: SITE("elephant", "saddle"),
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** rideMechanicalBull refuses a handle and saddle that are not staged. */
test("vehicle riding rideMechanicalBull refuses an unstaged bull", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.rideMechanicalBull(
    fixture.context({
      duration: 0.8,
      approach: 0.2,
      site: SITE("bull", "saddle"),
      handle: SITE("bull", "handle"),
      hand: "right",
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** rideMotorcycle refuses bar grips and rests that are not staged. */
test("vehicle riding rideMotorcycle refuses an unstaged motorcycle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.rideMotorcycle(
    fixture.context({
      approach: 0.2,
      duration: 0.8,
      site: SITE("bike", "seat"),
      feet: FEET("bike", "leftFootrest", "rightFootrest"),
      grips: FEET("bike", "leftGrip", "rightGrip"),
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** rideScooter refuses its floorboard and moving bar grips when unstaged. */
test("vehicle riding rideScooter refuses an unstaged scooter", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanVehicleRiding.rideScooter(
    fixture.context({
      approach: 0.2,
      duration: 0.8,
      site: SITE("scooter", "seat"),
      feet: FEET("scooter", "leftFoot", "rightFoot"),
      grips: FEET("scooter", "leftGrip", "rightGrip"),
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
