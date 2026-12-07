import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { levelWalkFootPitch } from "./levelWalkFootPitch";
import { prepareWalkFootTakeoff } from "./prepareWalkFootTakeoff";

describe("prepareWalkFootTakeoff", async () => {
  const body = await humanFixtureBody("m-average");
  const takeoff = prepareWalkFootTakeoff(body, "left");
  const ankle = { x: 0.1, y: body.measure.ankleHeight, z: 0 };

  test("picks the heel when the foot sits flat or dorsiflexed heel-down", () => {
    const flat = takeoff({ ankle, rotation: levelWalkFootPitch(0, 0), toes: 0 });
    assert.equal(flat.socket, "heel");
    const heelDown = takeoff({ ankle, rotation: levelWalkFootPitch(0, -25), toes: 0 });
    assert.equal(heelDown.socket, "heel");
  });

  test("shifts departure forward to ball or toe as plantarflexion pitches the forefoot down", () => {
    const pitched = takeoff({ ankle, rotation: levelWalkFootPitch(0, 35), toes: 0 });
    assert.ok(pitched.socket === "ball" || pitched.socket === "toe");
    assert.ok(pitched.point.z > ankle.z);
    assert.ok(pitched.point.y < ankle.y);
  });
});
