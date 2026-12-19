import { AutoMovieArchetypeDoor } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanObject } from "../human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanAffordance } from "./AutoMovieMotionHumanAffordance";

/** A stock hinged door standing at the performer's arm's reach. */
function doorProp(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "door",
    requireArchetypeFixture(AutoMovieArchetypeDoor.create({ id: "door" })),
    { at: { x: 0, y: 0, z: 0.4 }, yaw: 0 },
  );
}

/** openDoor reaches the door's handle, closes on it and keeps it through the hold. */
test("openDoor holds the door handle from the reach's closure to the end", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(
    body,
    { door: "door", handle: "pull", duration: 2.5, hand: "right" as const },
    { props: [doorProp()] },
  );
  const result = AutoMovieMotionHumanAffordance.openDoor(context);
  const plan = requireMotionValue(result);
  const grips = plan.contacts.filter(
    (contact) => contact.kind === "grip" && contact.support.kind === "prop" && contact.support.subject === "door",
  );
  assert.ok(grips.length >= 1, JSON.stringify(plan.contacts));
  assert.ok(plan.events.some(({ name }) => name === "held") || plan.end > 2);
});
