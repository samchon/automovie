import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareFoldHumanReach } from "./prepareFoldHumanReach";

const identity = { x: 0, y: 0, z: 0, w: 1 };

describe("prepareFoldHumanReach", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const contactAt = { x: -0.22, y: 1.18, z: 0.32 };
  const frame = (): IAutoMovieRigidTransform => ({
    position: contactAt,
    rotation: identity,
  });
  const toward = () => ({ x: -0.45, y: 0.95, z: 0.1 });

  test("places an elbow goal directly on the contact at maximum flexion and backs off a forearm goal by share * forearm", () => {
    const target = { type: "world" as const, transform: frame() };
    const elbowFold = prepareFoldHumanReach(
      context,
      {
        side: "right",
        goal: { effector: { type: "elbow", side: "right" }, target },
        shape: "fist",
        opening: 0,
        contact: 0.5,
        back: 0,
        uses: [],
        variations: [],
      },
      "arm",
      0,
      frame,
      toward,
    );
    assert.equal(elbowFold.uses.length, 0);
    const elbowGoal = elbowFold.read(context.entry.posture, 0.5);
    assert.equal(elbowGoal.elbow, "placed");
    assert.ok(vclose(elbowGoal.bend, contactAt, 1e-12));
    assert.ok(
      nclose(
        AutoMovieEngineVector3.distance(elbowGoal.point, elbowGoal.bend),
        body.measure.forearm,
        1e-12,
      ),
    );

    const forearmFold = prepareFoldHumanReach(
      context,
      {
        side: "right",
        goal: { effector: { type: "forearm", side: "right", share: 0.4 }, target },
        shape: "flat",
        opening: 0,
        contact: 0.5,
        back: 0,
        uses: [],
        variations: [],
      },
      "arm",
      0.4,
      frame,
      toward,
    );
    assert.equal(forearmFold.uses.length, 1);
    assert.equal(forearmFold.uses[0]!.key, "reach.margin");
    const forearmGoal = forearmFold.read(context.entry.posture, 0.5);
    assert.equal(forearmGoal.elbow, undefined);
    assert.ok(
      nclose(
        AutoMovieEngineVector3.distance(contactAt, forearmGoal.bend),
        0.4 * body.measure.forearm,
        1e-12,
      ),
    );
    assert.ok(
      nclose(
        AutoMovieEngineVector3.distance(forearmGoal.point, forearmGoal.bend),
        body.measure.forearm,
        1e-12,
      ),
    );
  });
});
