import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "../index";
import {
  assertTakeClean,
} from "../internal/test/motions/authoring/assertTakeClean";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";

/** A right fingertip touch reaches its own shoulder's nearest named patch. */
describe("touch self shoulder", () => {
  test("A right fingertip touch reaches its own shoulder's nearest named patch", async () => {
    const body = await humanFixtureBody("m-average");
    const regions = [
      "forehead",
      "sternum",
      "shoulderLeft",
      "shoulderRight",
    ] as const;
    const radius = 0.06;
    let chain = AutoMovieMotionHumanChain.subject("a").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 0.3 },
    });
    for (const region of regions)
      chain = chain.play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: {
          target: { kind: "self", region },
          hand: "right",
          kind: "hold",
          effector: "fingertips",
          hold: 0.15,
          site: { rule: "reach", within: radius },
        },
      });
    const take = new AutoMovieMotionHumanPerformance({
      seed: "ritual-latin",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: chain.node,
    });
    const touches = take.segments("a").filter(({ name }) => name === "touch");
    assert.equal(touches.length, regions.length);
    const touch = touches.at(-1)!;
    const ready = touch.motion.events.find(({ name }) => name === "ready")?.time;
    const relax = touch.motion.events.find(({ name }) => name === "relax")?.time;
    assert.ok(ready !== undefined && relax !== undefined && ready < relax);

    const film: number = touch.offset + (ready + relax) / 2;
    const shown = take.pose("a")(film);
    const shoulder = body.surfaces.regions.shoulderRight;
    const bones = body.poseResolution
      .prepareBones([shoulder.bone, "rightUpperArm"])
      .map(shown);
    const resolve =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
        shoulder,
      );
    const { point, normal } = resolve(
      bones[AutoMovieEngineBoneIndex[shoulder.bone]]!,
    );
    const arm = bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
    const toward = AutoMovieEngineVector3.subtract(arm, point);
    const along = AutoMovieEngineVector3.addScaled(
      toward,
      normal,
      -AutoMovieEngineVector3.dot(toward, normal),
    );
    const distance = AutoMovieEngineVector3.length(along);
    const contact = distance > radius
      ? AutoMovieEngineVector3.addScaled(point, along, radius / distance)
      : AutoMovieEngineVector3.add(point, along);
    const fingertip = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      "right",
      "indexTip",
    )(shown);
    const gap = AutoMovieEngineVector3.distance(fingertip.point, contact);
    assert.ok(
      gap <= 0.01,
      `the displayed fingertip misses the right shoulder by ${(gap * 1000).toFixed(1)} mm at ${film.toFixed(3)} s. Fingertip ${JSON.stringify(fingertip.point)}, patch ${JSON.stringify(contact)}`,
    );
    assertTakeClean("the right fingertip reaches its own shoulder", take);
  });
});
