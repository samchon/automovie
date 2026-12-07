import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { popliteal } from "./popliteal";
import { preparePerched } from "./preparePerched";

describe("preparePerched", () => {
  const entry = (
    body: IAutoMovieMotionHumanBody,
    left: { planted: boolean; y: number },
    right: { planted: boolean; y: number },
  ): IAutoMovieMotionHumanEntryState => {
    const base: IAutoMovieMotionHumanEntryState = motionActionContext(body, {}).entry;
    return {
      ...base,
      feet: {
        left: { ...base.feet.left, planted: left.planted, ankle: { x: 0.1, y: left.y, z: 0 } },
        right: { ...base.feet.right, planted: right.planted, ankle: { x: -0.1, y: right.y, z: 0 } },
      },
    };
  };

  test("needs both a socket above 1.2 popliteal heights and a foot off the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const perched = preparePerched(body);
    const height: number = popliteal(body);
    const ankle: number = body.measure.ankleHeight;
    const high: IAutoMovieVector3 = { x: 0, y: 1.3 * height, z: 0 };
    const ordinary: IAutoMovieVector3 = { x: 0, y: height, z: 0 };
    const grounded = entry(body, { planted: true, y: ankle }, { planted: true, y: ankle });
    const hanging = entry(body, { planted: false, y: ankle + 0.2 }, { planted: true, y: ankle });
    assert.equal(perched(hanging, high, 0), true);
    assert.equal(perched(grounded, high, 0), false);
    assert.equal(perched(hanging, ordinary, 0), false);
  });

  test("calls a planted ankle more than half the thigh's radius above standing height off the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const perched = preparePerched(body);
    const under: number = 0.25;
    const socket: IAutoMovieVector3 = { x: 0, y: under + 1.3 * popliteal(body), z: 0 };
    const standing: number = under + body.measure.ankleHeight;
    const half: number = body.measure.thighRadius / 2;
    const raised = (y: number) =>
      entry(body, { planted: true, y: standing }, { planted: true, y });
    assert.equal(perched(raised(standing + half * 1.01), socket, under), true);
    assert.equal(perched(raised(standing + half * 0.99), socket, under), false);
  });
});
