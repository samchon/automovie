import { AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanRifle } from "./AutoMovieMotionHumanRifle";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanTemplateFixture } from "../../../internal/test/motions/humanTemplateFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

const TARGET: IAutoMovieMotionTargetPoint = {
  kind: "point",
  at: { x: 0, y: 1.5, z: 5 },
  frame: "world",
};

function rifleProp(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "rifle",
    AutoMovieArchetypeStagePercussionRifle.create(),
    { at: { x: -0.2, y: 1, z: 0.25 }, yaw: 0, fixed: false },
  );
}

/** A misfire dips the barrel and stays on the aim line without recoil. */
test("rifle misfireRifle prepares the failed press without recoil", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanRifle.misfireRifle(
      fixture.context(
        { rifle: "rifle", target: TARGET } as never,
        { props: [rifleProp()], holds: { right: "rifle" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
  assert.ok(motion.events.some(({ name }) => name === "break"));
});

/** A line volley declares its drum, command orders and seeded misfire draw. */
test("rifle prepareVolleyTrack declares drum, orders and drawn misfires", (): void => {
  const orders = [{ order: "ready", start: 1 }, { order: "present", start: 2 }] as never;
  const track = AutoMovieMotionHumanRifle.prepareVolleyTrack({
    bpm: 100,
    beats: 8,
    drumStart: 0.5,
    meter: 4,
    orders,
    soldiers: ["a", "b"],
    misfireCount: 1,
    seed: "volley",
  });
  assert.equal(track.drum.type, "beats");
  if (track.drum.type === "beats") {
    assert.equal(track.drum.beats.bpm, 100);
    assert.equal(track.drum.beats.count, 8);
  }
  assert.deepEqual(track.commands, { type: "orders", orders });
  assert.equal(track.misfires.type, "drawn");
  if (track.misfires.type === "drawn") {
    assert.equal(track.misfires.count, 1);
    assert.equal(track.misfires.seed, "volley");
    assert.deepEqual(track.misfires.among, ["a", "b"]);
  }
});
