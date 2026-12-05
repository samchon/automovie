import type {
  IAutoMovieMotionHumanAquatic,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planAquaticPaddle } from "./planAquaticPaddle";
import { plan as aquaticPlan } from "../aquatic-motion/aquatic/plan";

test("prepares three canoe strokes over the selected knee and both feet", async () => {
  const body = await humanFixtureBody("m-average");
  const hull: IAutoMovieMotionHumanProp = {
    subject: "canoe",
    frame: {
      position: { x: 2, y: 0, z: 3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
  };
  const context = motionActionContext<IAutoMovieMotionHumanAquatic.IParams>(
    body,
    { kind: "canoeStroke", support: hull.subject, side: "left" },
    { props: [hull] },
  );
  const plan = planAquaticPaddle(context, "canoeStroke");
  assert.ok(Math.abs(plan.end - 3.72) < 1e-12);
  assert.deepEqual(plan.events[0], { name: "catch1", time: 0 });
  assert.equal(plan.events[1]?.name, "extract1");
  assert.ok(Math.abs(plan.events[1]!.time - 0.6076) < 1e-12);
  assert.deepEqual(plan.events.at(-1), { name: "relax", time: plan.end });
  assert.deepEqual(
    plan.contacts.map(({ part, kind }) => [part, kind]),
    [
      ["leftLowerLeg", "bear"],
      ["leftFoot", "plant"],
      ["rightFoot", "plant"],
    ],
  );
  for (const contact of plan.contacts) {
    assert.equal(contact.support.kind, "prop");
    assert.equal(contact.support.subject, "canoe");
  }
});

test("keeps the shared support refusal through both sail and paddle dispatch", async () => {
  const body = await humanFixtureBody("m-average");
  for (const kind of ["sailTack", "sailAbort", "kayakStroke"] as const)
    assert.throws(
      () =>
        aquaticPlan(
          motionActionContext<IAutoMovieMotionHumanAquatic.IParams>(body, {
            kind,
          }),
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "support" &&
        error.value === null,
    );
});
