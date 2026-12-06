import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPosture, IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrunkAnkleMidpoint } from "./prepareHumanTrunkAnkleMidpoint";

describe("prepareHumanTrunkAnkleMidpoint", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  const { left, right } = context.entry.feet;
  const midpoint = prepareHumanTrunkAnkleMidpoint(context);
  const posture = (limbs: IAutoMovieMotionHumanPosture["limbs"]): IAutoMovieMotionHumanPosture => ({
    ...context.entry.posture,
    limbs,
  });
  const half = (a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: (a.x + b.x) / 2,
    y: (a.y + b.y) / 2,
    z: (a.z + b.z) / 2,
  });

  test("is halfway between the entry's planted ankles when the posture leaves both legs to the base", (): void => {
    assert.ok(vclose(midpoint(posture({})), half(left.ankle, right.ankle), 1e-12));
  });

  test("takes a leg's goal point in place of its entry plant", (): void => {
    const stepped: IAutoMovieVector3 = { x: 0.4, y: 0.08, z: 0.3 };
    const leftLeg = { ...context.entry.posture.limbs.leftLeg!, point: stepped };
    assert.ok(vclose(midpoint(posture({ leftLeg })), half(stepped, right.ankle), 1e-12));
  });
});
