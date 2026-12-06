import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { popliteal } from "./popliteal";
import { preparePerched } from "./preparePerched";

describe("preparePerched", () => {
  const entry = (
    left: { planted: boolean; y: number },
    right: { planted: boolean; y: number },
  ): IAutoMovieMotionHumanEntryState =>
    ({
      feet: {
        left: { planted: left.planted, ankle: { x: 0.1, y: left.y, z: 0 } },
        right: { planted: right.planted, ankle: { x: -0.1, y: right.y, z: 0 } },
      },
    }) as unknown as IAutoMovieMotionHumanEntryState;

  test("needs both a socket above 1.2 popliteal heights and a foot off the floor", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const perched = preparePerched(body);
    const height: number = popliteal(body);
    const ankle: number = body.measure.ankleHeight;
    const high: IAutoMovieVector3 = { x: 0, y: 1.3 * height, z: 0 };
    const ordinary: IAutoMovieVector3 = { x: 0, y: height, z: 0 };
    const grounded = entry({ planted: true, y: ankle }, { planted: true, y: ankle });
    const hanging = entry({ planted: false, y: ankle + 0.2 }, { planted: true, y: ankle });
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
      entry({ planted: true, y: standing }, { planted: true, y });
    assert.equal(perched(raised(standing + half * 1.01), socket, under), true);
    assert.equal(perched(raised(standing + half * 0.99), socket, under), false);
  });
});
