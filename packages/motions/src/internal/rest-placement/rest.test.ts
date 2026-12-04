import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanRest,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { rest } from "./rest";

test("keeps the supporting palm on whichever arm moves to the chin", async () => {
  const body = await humanFixtureBody("f-small");
  const { sockets, regions } = body.surfaces;
  const hold = 0.5;

  for (const { params, fist, palm, elbow } of [
    {
      params: { left: "elbowSupport", right: "chinRest" },
      fist: sockets.fistRight,
      palm: sockets.palmLeft,
      elbow: regions.elbowRight,
    },
    {
      params: { left: "chinRest", right: "elbowSupport" },
      fist: sockets.fistLeft,
      palm: sockets.palmRight,
      elbow: regions.elbowLeft,
    },
  ] as const) {
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "thinking-rest",
      performers: [{
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "rest",
        template: rest,
        params: { ...params, hold },
      }).node,
    });
    const [segment] = performance.segments("a");
    assert.ok(segment);
    const cue = segment.motion.events.find(({ name }) => name === "placed");
    assert.ok(cue !== undefined && cue.time > 0);
    const placed = segment.offset + cue.time;
    assert.ok(Math.abs(segment.end - placed - hold) <= 1e-9);

    const read = performance.bones("a");
    const partial = performance.preparePerformer("a").prepareBones([palm.bone]);
    const locations = [fist, regions.chin, palm, elbow].map(prepareLocation);
    const palmAt = prepareLocation(palm);
    const follower = palm.bone === "leftHand" ? "leftArm" : "rightArm";
    const { upper, lower, effector } = body.chains[follower]!.chain;
    function pointsAt(time: number) {
      const bones = read(time);
      return locations.map((location) => location(bones));
    }

    const times = [placed, placed + hold / 2, segment.end];
    const samples = times.map(pointsAt);
    for (const [fistAt, chinAt, palmAt, elbowAt] of samples) {
      assert.ok(
        AutoMovieEngineVector3.distance(fistAt!, chinAt!) <= AutoMovieEngineFilmTolerance.SITE,
        `${params.left}: the fist stays at the chin`,
      );
      assert.ok(
        AutoMovieEngineVector3.distance(palmAt!, elbowAt!) <= AutoMovieEngineFilmTolerance.SITE,
        `${params.left}: the palm stays at the moving elbow`,
      );
    }
    for (let index = times.length - 1; index >= 0; --index) {
      const time = times[index]!;
      assert.deepEqual(pointsAt(time), samples[index]);
      assert.deepEqual(palmAt(partial(time)), samples[index]![2]);
      const full = segment.composed.own(time).joints;
      const selected = segment.composed.own(time, [follower]).joints;
      for (const bone of [upper, lower, effector]) {
        assert.ok(full[bone]);
        assert.deepEqual(selected[bone], full[bone], `${follower} reads the driving arm`);
      }
    }
    assert.deepEqual(pointsAt(placed), samples[0]);
  }

  assert.throws(
    () => rest(motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, {
      left: "elbowSupport",
      right: "side",
    })),
    (error) => error instanceof AutoMovieMotionHumanRefusal && error.value === "elbowSupport",
  );
});

function prepareLocation(surface: IAutoMovieHumanoidSurfaces.IFrame) {
  const locate = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface);
  const index = AutoMovieEngineBoneIndex[surface.bone];
  return (bones: IAutoMovieResolvedBones) => locate(bones[index]!);
}
