import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanWeaponGirthArmRadii } from "./humanWeaponGirthArmRadii";
import { humanWeaponGirthLegRadii } from "./humanWeaponGirthLegRadii";
import { humanWeaponSegments } from "./humanWeaponSegments";

describe("humanWeaponSegments", async () => {
  const body = await humanFixtureBody("m-average");

  test("builds three outward tapered arm capsules with live window and girth radii", () => {
    const [above, below, last] = humanWeaponGirthArmRadii(body);
    const segments = humanWeaponSegments(body, "rightArm", 0.2, 0.7);
    assert.deepEqual(
      segments.map((s) => [s.id, s.bone, s.start, s.end]),
      [
        ["rightArm.upperArm", "rightUpperArm", 0.2, 0.7],
        ["rightArm.forearm", "rightLowerArm", 0.2, 0.7],
        ["rightArm.fist", "rightHand", 0.2, 0.7],
      ],
    );
    assert.equal(segments[0]!.radius, above[0]);
    assert.equal(segments[1]!.radius, below[0]);
    assert.equal(segments[2]!.radius, last[0]);
    assert.equal(segments[2]!.tailRadius, last[1] === last[0] ? undefined : last[1]);
  });

  test("builds three outward leg capsules ending at the ball socket for either leg", () => {
    const [above, below, last] = humanWeaponGirthLegRadii(body);
    const left = humanWeaponSegments(body, "leftLeg", 0.1, 0.5);
    assert.deepEqual(
      left.map((s) => [s.id, s.bone]),
      [
        ["leftLeg.thigh", "leftUpperLeg"],
        ["leftLeg.shin", "leftLowerLeg"],
        ["leftLeg.foot", "leftFoot"],
      ],
    );
    assert.deepEqual(left[2]!.tail, body.surfaces.sockets.ballLeft.point);
    assert.equal(left[0]!.radius, above[0]);
    assert.equal(left[1]!.radius, below[0]);
    assert.equal(left[2]!.radius, last[0]);
  });
});
