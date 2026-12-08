import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionTarget,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanPerformance } from "../../perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanStrike } from "../../striking/AutoMovieMotionHumanStrike";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { STRIKING_DISCIPLINE } from "./STRIKING_DISCIPLINE";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

/** A jab from `a` at `b`'s face, performed at a level and a seed. */
function jab(
  body: IAutoMovieMotionHumanBody,
  level: IAutoMovieProficiency.Level,
  seed: string,
  manner?: IAutoMovieMotionHumanPunch.IManner,
): IAutoMovieMotionHumanSegment {
  const face: (subject: string) => IAutoMovieMotionTarget = (subject) => ({
    kind: "person",
    subject,
    region: "face",
  });
  const performance: IAutoMovieMotionHumanPerformance.IView = new AutoMovieMotionHumanPerformance({
    seed,
    performers: (["a", "b"] as const).map((subject) => ({
      subject,
      body,
      at: { x: 0, y: 0, z: subject === "a" ? 0 : 0.75 },
      yaw: subject === "a" ? 0 : 180,
      proficiency: { type: "level", level } as const,
    })),
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({
        name: "guard",
        template: AutoMovieMotionHumanStrike.guard,
        params: { duration: 0.8, facing: face("b") },
      })
      .play({
        name: "punch",
        template: AutoMovieMotionHumanStrike.punch,
        params: {
          technique: "straight",
          at: face("b"),
          ...(manner === undefined ? {} : { manner }),
        },
        discipline: STRIKING_DISCIPLINE,
      })
      .with(
        AutoMovieMotionHumanChain.subject("b").play({
          name: "guard",
          template: AutoMovieMotionHumanStrike.guard,
          params: { duration: 2, facing: face("a") },
        }),
      ).node,
  });
  return performance.segments("a").find((segment) => segment.name === "punch")!;
}

/** The punch's planned contact point. */
function planned(segment: IAutoMovieMotionHumanSegment): IAutoMovieVector3 {
  const record = segment.motion.weapons.find((weapon) => weapon.record !== undefined)?.record?.();
  assert.ok(record !== undefined, "the punch carries no strike record");
  return record.planned;
}

/** A variation the punch reports, by key. */
function reported(segment: IAutoMovieMotionHumanSegment, key: string): number | undefined {
  return segment.motion.variations.find((use) => use.key === key)?.value;
}

describe("prepareHumanStrikePunch", () => {
  test("spreads the aimed point by the manner's variation and replays it on the same seed", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const still: IAutoMovieVector3 = planned(jab(body, "trained", "aim"));
    const spread: IAutoMovieVector3 = planned(jab(body, "trained", "aim", { variation: 1 }));
    const again: IAutoMovieVector3 = planned(jab(body, "trained", "aim", { variation: 1 }));
    assert.deepEqual(again, spread);
    const moved: number = Math.hypot(spread.x - still.x, spread.y - still.y, spread.z - still.z);
    assert.ok(moved > 0, "the spread left the aimed point in place");
    assert.ok(moved <= body.measure.headRadius + 1e-9, `moved ${moved} m past a head radius`);
  });

  test("weighs the guard drop at full depth for a novice and none for an elite", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    assert.equal(reported(jab(body, "novice", "drop"), "guard.drop.weight"), 1);
    assert.equal(reported(jab(body, "elite", "drop"), "guard.drop.weight"), 0);
  });
});
