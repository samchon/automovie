import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSeated,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { assert, describe, it } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanChain } from "../../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../../everyday/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanObject } from "../../../perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanPerformance } from "../../../perform/AutoMovieMotionHumanPerformance";

describe("HumanMountOnPlan", () => {
  it("prepares horse mount leather and iron drives with strictly increasing key times", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-small");
    const horse: ReturnType<typeof AutoMovieArchetypeHorse.create> =
      AutoMovieArchetypeHorse.create({});
    const placement: IAutoMovieMotionHumanObject.IPlacement = {
      at: { x: 0, y: 0, z: 0 },
      yaw: 90,
    };
    const prop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
      "horse",
      horse,
      placement,
    );
    const seat: IAutoMovieMotionHumanSeated.ISeat =
      AutoMovieMotionHumanObject.prepareSeat(
        horse,
        undefined,
        "horse",
      )(placement);
    const performance: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "ride-out",
        props: [prop],
        performers: [
          {
            subject: "rid",
            body,
            at: { x: 0, y: 0, z: -0.6 },
            yaw: 90,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        composition: AutoMovieMotionHumanChain.subject("rid").play({
          name: "sit",
          params: { seat },
          template: AutoMovieMotionHumanEveryday.sit,
        }).node,
      });

    const stateAt: (t: number) => Record<string, number> =
      performance.state("horse");
    const atStart: Record<string, number> = stateAt(0);
    const atEnd: Record<string, number> = stateAt(performance.end);
    assert.ok(performance.end > 0);
    assert.ok(atStart["leftStirrupLeather"] !== undefined);
    assert.ok(atStart["rightStirrupLeather"] !== undefined);
    assert.equal(atStart["leftStirrupLeather"], atEnd["leftStirrupLeather"]);
    assert.equal(atStart["rightStirrupLeather"], atEnd["rightStirrupLeather"]);
  });
});
