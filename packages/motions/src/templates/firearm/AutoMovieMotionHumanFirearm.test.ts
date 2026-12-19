import { AutoMovieArchetypeHandgun } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionTargetPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanFirearm } from "./AutoMovieMotionHumanFirearm";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { humanTemplateFixture } from "../../internal/test/motions/humanTemplateFixture";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";

const TARGET: IAutoMovieMotionTargetPoint = {
  kind: "point",
  at: { x: 0, y: 1.5, z: 5 },
  frame: "world",
};

function gunProp(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "gun",
    requireArchetypeFixture(AutoMovieArchetypeHandgun.create({ kind: "pistol" } as never)),
    { at: { x: -0.2, y: 0.95, z: 0.2 }, yaw: 0, fixed: false },
  );
}

/** draw lifts the holstered handgun by its grip into the right hand. */
test("firearm draw prepares the holstered pickup and lift", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanFirearm.draw(
      fixture.context(
        { prop: "gun", hand: "right" } as never,
        { props: [gunProp()] },
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** holster puts the held handgun back on the hips. */
test("firearm holster prepares the put-down to the hips", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const gun = gunProp();
  const motion = requireMotionValue(
    AutoMovieMotionHumanFirearm.holster(
      fixture.context(
        { prop: "gun", hand: "right", on: "hips" } as never,
        { props: [gun], holds: { right: "gun" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
});

/** present brings the held handgun to each authored carriage and holds it. */
test.each(["aim", "highReady", "lowReady"] as const)(
  "firearm present brings the gun to the %s carriage",
  async (carriage): Promise<void> => {
    const fixture = await humanTemplateFixture();
    const gun = gunProp();
    const motion = requireMotionValue(
      AutoMovieMotionHumanFirearm.present(
        fixture.context(
          { gun: "gun", target: TARGET, carriage, hold: 0.6 },
          { props: [gun], holds: { right: "gun" } } as never,
        ),
      ),
    );
    assert.ok(motion.end > 0);
  },
);

/** fire presses the trigger, breaks the shot and returns the muzzle. */
test("firearm fire prepares the shot break and muzzle rise", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const gun = gunProp();
  const motion = requireMotionValue(
    AutoMovieMotionHumanFirearm.fire(
      fixture.context(
        { gun: "gun", target: TARGET },
        { props: [gun], holds: { right: "gun" } } as never,
      ),
    ),
  );
  assert.ok(motion.end > 0);
  assert.ok(motion.events.some(({ name }) => name === "break"));
});

/** surrender raises both hands to the head for the authored hold. */
test("firearm surrender prepares the hands-up hold", async (): Promise<void> => {
  const fixture = await humanTemplateFixture();
  const motion = requireMotionValue(
    AutoMovieMotionHumanFirearm.surrender(fixture.context({ hold: 1.2 })),
  );
  assert.ok(motion.end > 0);
});
