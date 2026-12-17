import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieMotionHumanTerrain } from "../../templates/locomotion/terrain/AutoMovieMotionHumanTerrain";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { MEDIUM_WALK_CUTS } from "./MEDIUM_WALK_CUTS";
import { terrainMediumWalk } from "./terrainMediumWalk";

describe("terrainMediumWalk fitted steps", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("an admitted walk arrives as the medium walk family with its cuts", (): void => {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk> =
      motionActionContext(body, { to: { x: 0, y: 0, z: 2 } }, { offset: 1 });
    const walked: IAutoMovieMotionHumanPrepared = requireMotionValue(terrainMediumWalk(context));
    assert.equal(walked.family, "mediumWalk");
    assert.equal(walked.decisive, "arrived");
    assert.equal(walked.interrupts, MEDIUM_WALK_CUTS);
    assert.ok(walked.end > 0);
  });

  test("each walk yields its own fresh free channels", (): void => {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk> =
      motionActionContext(body, { to: { x: 0, y: 0, z: 2 } }, { offset: 1 });
    const first: IAutoMovieMotionHumanPrepared = requireMotionValue(terrainMediumWalk(context));
    const second: IAutoMovieMotionHumanPrepared = requireMotionValue(terrainMediumWalk(context));
    const yields: readonly string[] = ["head", "leftArm", "rightArm", "leftHand", "rightHand"];
    assert.deepEqual(first.yields, yields);
    assert.deepEqual(second.yields, yields);
    assert.notEqual(first.yields, second.yields);
  });

  test("a refused walk never reports arrival as success", (): void => {
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTerrain.IMediumWalk> =
      motionActionContext(body, { to: { x: 0, y: 0, z: 2 } }, { base: { kind: "kneeling" } });
    const refused: ReturnType<typeof terrainMediumWalk> = terrainMediumWalk(context);
    assert.equal(readMotionFinding(refused).kind, "base");
    assert.equal(refused.value, null);
  });
});
