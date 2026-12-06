import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { exerciseKeyStanding } from "../exercise-keys/exerciseKeyStanding";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";
import { prepareWorkoutBlends } from "./prepareWorkoutBlends";

describe("prepareWorkoutBlends", async () => {
  const body = await humanFixtureBody("m-average");
  const a = exerciseKeyStanding(body);
  const b = prepareExerciseKeyFrom(body)({}, { shoulder: 90 }, {}, {});
  const c = prepareExerciseKeyFrom(body)({}, { shoulder: 45 }, {}, {});

  test("reuses one prepared blend reader per distinct ordered (a, b) pair while separating reversed or different pairs", () => {
    const blends = prepareWorkoutBlends([
      { a, b },
      { a: b, b: a },
      { a, b },
      { a, b: c },
    ]);
    assert.equal(blends.length, 4);
    assert.equal(blends[0], blends[2]);
    assert.notEqual(blends[0], blends[1]);
    assert.notEqual(blends[0], blends[3]);
    const atStart = blends[0]!(0).joints;
    const atEnd = blends[0]!(1).joints;
    for (const [bone, angle] of Object.entries(atStart))
      assert.deepEqual(angle, a.joints[bone as keyof typeof a.joints] ?? [0, 0, 0]);
    for (const [bone, angle] of Object.entries(atEnd))
      assert.deepEqual(angle, b.joints[bone as keyof typeof b.joints] ?? [0, 0, 0]);
  });
});
