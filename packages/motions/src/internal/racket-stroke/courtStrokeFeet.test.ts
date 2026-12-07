import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { motionClock } from "../phase-clock/motionClock";
import { courtStrokeFeet } from "./courtStrokeFeet";

describe("courtStrokeFeet", () => {
  test("splits stepping foot ground windows around the swing and returns after relax", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const stance = context.entry.feet;
    const landings = {
      left: stance.left,
      right: {
        ...stance.right,
        ankle: {
          x: stance.right.ankle.x + 0.16,
          y: stance.right.ankle.y,
          z: stance.right.ankle.z + 0.24,
        },
      },
    };
    const clock = motionClock(1.0, [
      { name: "stepStart", time: 0.1 },
      { name: "plant", time: 0.4 },
      { name: "relax", time: 0.8 },
    ]);
    const { primitives, contacts } = courtStrokeFeet({
      body,
      stance,
      landings,
      stepFoot: "right",
      clock,
      clearance: 0.06,
      flight: {
        enabled: false,
        takeoff: 0,
        landing: 0,
        airborne: () => false,
        lift: () => 0,
      },
    });

    assert.equal(primitives.length, 2);
    assert.deepEqual(
      contacts.map((c) => [c.part, c.start, c.end]),
      [
        ["leftFoot", 0, 1],
        ["rightFoot", 0, 0.1],
        ["rightFoot", 0.4, 0.8],
      ],
    );

    const atMidStep = primitives[1]!.write(context.entry.posture, 0.25);
    const atPlant = primitives[1]!.write(context.entry.posture, 0.5);
    assert.equal(atMidStep.limbs.rightLeg?.planted, undefined);
    assert.ok(atMidStep.limbs.rightLeg!.point.y > stance.right.ankle.y + 0.02);
    assert.equal(atPlant.limbs.rightLeg?.planted, true);
    assert.ok(
      vclose(
        {
          x: atPlant.limbs.rightLeg!.point.x - atMidStep.limbs.rightLeg!.point.x,
          y: 0,
          z: atPlant.limbs.rightLeg!.point.z - atMidStep.limbs.rightLeg!.point.z,
        },
        { x: 0.08, y: 0, z: 0.12 },
        0.03,
      ),
    );
  });

  test("interrupts both foot plants over an airborne jump window and lifts ankles", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const stance = context.entry.feet;
    const clock = motionClock(1.2, [
      { name: "stepStart", time: 0.1 },
      { name: "plant", time: 0.3 },
      { name: "relax", time: 1.0 },
    ]);
    const { primitives, contacts } = courtStrokeFeet({
      body,
      stance,
      landings: stance,
      stepFoot: undefined,
      clock,
      clearance: 0.05,
      flight: {
        enabled: true,
        takeoff: 0.5,
        landing: 0.7,
        airborne: (t) => t > 0.5 && t < 0.7,
        lift: (t) => (t > 0.5 && t < 0.7 ? 0.12 : 0),
      },
    });

    assert.deepEqual(
      contacts.map((c) => [c.part, Number(c.start.toFixed(6)), Number(c.end.toFixed(6))]),
      [
        ["leftFoot", 0, Number((0.5 / 1.2).toFixed(6))],
        ["leftFoot", Number((0.7 / 1.2).toFixed(6)), 1],
        ["rightFoot", 0, Number((0.5 / 1.2).toFixed(6))],
        ["rightFoot", Number((0.7 / 1.2).toFixed(6)), 1],
      ],
    );

    const grounded = primitives[0]!.write(context.entry.posture, 0.2);
    const airborne = primitives[0]!.write(context.entry.posture, 0.6);
    assert.equal(grounded.limbs.leftLeg?.planted, true);
    assert.equal(airborne.limbs.leftLeg?.planted, undefined);
    assert.ok(
      nclose(
        airborne.limbs.leftLeg!.point.y - grounded.limbs.leftLeg!.point.y,
        0.12,
        1e-9,
      ),
    );
  });
});
