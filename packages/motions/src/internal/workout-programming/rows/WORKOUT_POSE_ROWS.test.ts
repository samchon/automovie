import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { WORKOUT_POSE_ROWS } from "./WORKOUT_POSE_ROWS";

describe("WORKOUT_POSE_ROWS", () => {
  test("both staged dance turns pivot on the left toes for one repetition", (): void => {
    for (const row of [WORKOUT_POSE_ROWS.spin, WORKOUT_POSE_ROWS.underarmTurn]) {
      assert.equal(row.base, "standing");
      assert.deepEqual(row.pin, ["leftToes"]);
      assert.deepEqual(row.supports, [{ part: "leftFoot", kind: "pivot" }]);
      assert.equal(row.count, 1);
    }
  });
});
