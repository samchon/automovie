import type {
  IAutoMovieCompilerLocation,
  IAutoMovieHumanInput,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { F_SMALL } from "../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../internal/test/people/M_AVERAGE";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/body/AutoMovieMotionHumanMeasure.test.ts",
  line: 12,
  column: 3,
};

describe("compiler humanoid body measures", () => {
  test("measure and bodyMeasure report consistent arm, leg and stature dimensions across small and average bodies", () => {
    const compiler = motionSession();
    const average: IAutoMovieHumanInput = { type: "human", id: "m-average", location, parameters: M_AVERAGE.params };
    const small: IAutoMovieHumanInput = { type: "human", id: "f-small", location, parameters: F_SMALL.params };

    const read = (human: IAutoMovieHumanInput) => {
      const full = compiler.model.product(human, { type: "measure" });
      if (!full.success) assert.fail(JSON.stringify(full.errors));
      const one = (name: keyof typeof full.value): number => {
        const res = compiler.model.product(human, { type: "bodyMeasure", name });
        if (!res.success) assert.fail(JSON.stringify(res.errors));
        return res.value;
      };
      for (const name of ["stature", "upperArm", "forearm", "hand", "thigh", "shank", "ankleHeight"] as const)
        assert.ok(Math.abs(one(name) - full.value[name]) < 1e-12, `${human.id}.${name}`);
      return full.value;
    };

    const avg = read(average);
    const sml = read(small);

    for (const m of [avg, sml]) {
      const armWrist = m.upperArm + m.forearm;
      const armTip = armWrist + m.hand;
      const legAnkle = m.thigh + m.shank;
      const legSole = legAnkle + m.ankleHeight;
      assert.ok(armWrist > 0 && armTip > armWrist);
      assert.ok(legAnkle > 0 && legSole > legAnkle);
    }
    assert.ok(sml.upperArm + sml.forearm + sml.hand < avg.upperArm + avg.forearm + avg.hand);
    assert.ok(sml.thigh + sml.shank + sml.ankleHeight < avg.thigh + avg.shank + avg.ankleHeight);
    assert.ok(sml.stature < avg.stature);
  });
});
