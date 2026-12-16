import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanObject, type AutoMovieMotionHumanWardrobe } from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";
import { WARDROBE_RECOVERY_CUTS } from "./WARDROBE_RECOVERY_CUTS";
import { prepareWardrobeThread } from "./prepareWardrobeThread";

test("a threaded sleeve publishes the shared recovery cut table by reference", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posed: IAutoMovieResolvedBones =
    body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
  const shoulder: IAutoMovieVector3 = posed[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition;
  const other: IAutoMovieVector3 = posed[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition;
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    requireArchetypeFixture(AutoMovieArchetypeStageJacket.create({
      id: "jacket", width: 0.39, depth: 0.3, length: 0.48,
      sleeveWidth: 0.19, sleeveLength: 0.04, zipTravel: 0.15,
    })),
    {
      at: {
        x: (shoulder.x + other.x) / 2,
        y: (shoulder.y + other.y) / 2 - 0.085,
        z: (shoulder.z + other.z) / 2 + 0.1,
      },
      yaw: 0,
    },
  );
  const params: AutoMovieMotionHumanWardrobe.IThread = {
    kind: "sleeveIn", prop: jacket.subject, side: "left",
    approach: 1, passage: 0.125, recover: 0.5,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IThread> =
    motionActionContext(body, params, { props: [jacket] });
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(prepareWardrobeThread(context));
  assert.equal(motion.decisive, "sleeveClear");
  assert.equal(motion.family, "wardrobe");
  assert.equal(motion.interrupts, WARDROBE_RECOVERY_CUTS);
});
