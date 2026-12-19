import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

/** pickUpCuts returns a fresh copy of the pickup cut table. */
test("handling pickUpCuts returns a fresh pickup cut table", (): void => {
  const first = AutoMovieMotionHumanHandling.pickUpCuts();
  const second = AutoMovieMotionHumanHandling.pickUpCuts();
  assert.notEqual(first, second);
  assert.ok(Object.keys(first).length > 0);
  assert.deepEqual(first, second);
});

/** putDownCuts returns a fresh copy of the put-down cut table. */
test("handling putDownCuts returns a fresh put-down cut table", (): void => {
  const first = AutoMovieMotionHumanHandling.putDownCuts();
  const second = AutoMovieMotionHumanHandling.putDownCuts();
  assert.notEqual(first, second);
  assert.ok(Object.keys(first).length > 0);
  assert.deepEqual(first, second);
});

/** drawFromCarrier refuses a draw when the carrier and held object are not staged. */
test("handling drawFromCarrier refuses an unstaged carrier draw", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHandling.drawFromCarrier(
    fixture.context({
      prop: "sword",
      hand: "right",
      from: { prop: "scabbard", point: "seat", aperture: "mouth" },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});

/** harp prepares the authored open-string passage on the harp. */
test("handling harp prepares the authored passage on the harp", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanHandling.harp(
      fixture.context({
        prop: "harp",
        notes: [{ pitch: 69, time: 0, duration: 0.4 }],
        duration: 1,
      } as never),
    ),
  );
  assert.ok(motion.end > 0);
});

/** play prepares the authored score on the instrument. */
test("handling play prepares the authored score on the instrument", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanHandling.play(
      fixture.context({
        instrument: { type: "keys", prop: "piano", travel: 0.01, zero: 60 },
        notes: [{ pitch: 60, time: 0, duration: 0.4 }],
        duration: 1,
      } as never),
    ),
  );
  assert.ok(motion.end > 0);
});

/** putDownAperture refuses to seat a prop through an unstaged receptacle. */
test("handling putDownAperture refuses an unstaged receptacle", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const result = AutoMovieMotionHumanHandling.putDownAperture(
    fixture.context({
      prop: "sword",
      hand: "right",
      onto: { prop: "scabbard", aperture: "mouth", point: "seat" },
    } as never),
  );
  assert.ok(!result.success);
  const finding = readMotionFinding(result);
  assert.ok(finding.path.length > 0);
});
