import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitRanges } from "./admitRanges";
import { prepareViaPoints } from "./prepareViaPoints";

test("admits a joint at its range end and reports the key outside its override", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const bones = [...body.bones];
  bones[AutoMovieEngineBoneIndex.head] = {
    ...bones[AutoMovieEngineBoneIndex.head]!,
    constraint: { flexion: { min: -9, max: 17 }, abduction: null, twist: null },
  };
  const limited: IAutoMovieMotionHumanBody = { ...body, bones };
  const times: readonly number[] = [0, 1];
  const keyed = [{ time: "opening" }, { time: "closing" }];
  const path = (final: number): ReturnType<typeof prepareViaPoints> =>
    prepareViaPoints(
      times,
      [[0, 0, 0, 0, 0, 0, -9, 0, 0], [0, 0, 0, 0, 0, 0, final, 0, 0]],
      ["stop", "stop"],
    );
  assert.doesNotThrow(() => admitRanges(limited, times, path(17), ["head"], keyed));
  assert.throws(
    () => admitRanges(limited, times, path(18), ["head"], keyed),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "keys[1].posture");
      assert.equal(error.value, "closing");
      assert.deepEqual(error.feasible, { kind: "range", minimum: -9, maximum: 17, unit: "degrees" });
      return true;
    },
  );
});
