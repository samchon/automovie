import { AutoMovieArchetypeStagePercussionRifle } from "@automovie/archetypes";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanRifle } from "./AutoMovieMotionHumanRifle";

/**
 * A failed press dips the barrel at `misfire`, 0.12 s after the start, holds it
 * 0.36 s and then the authored hold, so a 0.5 s hold ends the press at 0.98 s.
 */
test("misfireRifle holds the dipped barrel and then the authored hold", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const rifle: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "rifle",
    AutoMovieArchetypeStagePercussionRifle.create(),
    { at: { x: -0.2, y: 1.0, z: 0.25 }, yaw: 0, fixed: false },
  );
  const params: AutoMovieMotionHumanRifle.IMisfireRifle = {
    rifle: "rifle",
    hold: 0.5,
  };
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanRifle.misfireRifle(
      motionActionContext(body, params, {
        props: [rifle],
        holds: { right: "rifle", left: "rifle" },
        carried: { right: IN_HAND, left: IN_HAND },
      }),
    ),
  );
  assert.equal(plan.decisive, "misfire");
  assert.equal(
    plan.events.find((event) => event.name === "misfire")?.time,
    0.12,
  );
  assert.ok(Math.abs(plan.end - 0.98) < 1e-9);
});

/** The rifle carried at the hand's own frame. */
const IN_HAND: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieCoreQuaternion.identity(),
};
