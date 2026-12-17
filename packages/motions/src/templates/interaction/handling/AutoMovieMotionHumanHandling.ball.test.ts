import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import { AutoMovieHumanBodyAnatomy, AutoMovieHumanCanonicalBody } from "@automovie/human";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { m2 } from "../../../executable/population/human-parameters/internal/m2";
import {
  AutoMovieMotionHumanBody,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
} from "../../../index";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

test("a pitcher lifts the floor ball vertically and carries its centre rigidly in the hand", () => {
  const rig = AutoMovieHumanCanonicalBody.prepare(m2, { id: "m2", mass: 76 });
  const body = AutoMovieMotionHumanBody.create(
    rig.skeleton, rig.profile, rig.anthropometry, AutoMovieHumanBodyAnatomy.sexOf(m2),
  );
  const ball = AutoMovieMotionHumanObject.prop(
    "baseball",
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create({ id: "baseball", kind: "baseball" })),
    { at: { x: 0.22, y: 0, z: 5.8 }, yaw: 0 },
  );
  const film = requireMotionValue(AutoMovieMotionHumanPerformance.prepare({
    seed: "at-bat",
    performers: [{
      subject: "pit", body, at: { x: 0, y: 0, z: 6 }, yaw: 180,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [ball],
    composition: AutoMovieMotionHumanChain.subject("pit").play({
      name: "pickUp", template: AutoMovieMotionHumanHandling.pickUp,
      params: { prop: "baseball", hand: "right", handle: "grip", lift: 0.1 },
    }).node,
  }));
  const events = film.segments("pit")[0]!.motion.events;
  const closed = events.find((event) => event.name === "gripClosed")!.time;
  const liftOff = events.find((event) => event.name === "liftOff")!.time;
  const lifted = events.find((event) => event.name === "lifted")!.time;
  assert.ok(closed < liftOff && liftOff < lifted && lifted < film.end);
  const read = film.prop("baseball");
  const bones = film.bones("pit");
  const shape = ball.shapes![0]!;
  assert.ok(shape.kind === "sphere");
  function centre(time: number): IAutoMovieVector3 {
    return AutoMovieCoreRigidTransform.prepareCompose(read(time))(shape.transform).position;
  }
  function local(time: number): IAutoMovieVector3 {
    const hand = bones(time)[AutoMovieCoreBoneIndex.rightHand]!;
    return AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(hand.worldRotation),
      AutoMovieCoreVector3.subtract(centre(time), hand.worldPosition),
    );
  }
  const grasp = local(closed);
  const floor = centre(0);
  assert.equal(floor.y, shape.radius);
  assert.deepEqual(centre(closed), floor);
  assert.ok(AutoMovieCoreVector3.distance(centre(liftOff), floor) <= AutoMovieCoreFilmTolerance.REFINEMENT);
  const expected = { ...floor, y: floor.y + 0.1 };
  assert.ok(AutoMovieCoreVector3.distance(centre(lifted), expected) <= AutoMovieCoreFilmTolerance.REFINEMENT);
  // The prop's material frame follows the wrist. Its centre is invariant
  // in hand space to floating-point composition error, even during a turn.
  const end = centre(film.end);
  assert.ok(end.y > expected.y);
  for (let i = 128; i >= 0; --i) {
    const time = closed + (film.end - closed) * i / 128;
    assert.ok(AutoMovieCoreVector3.distance(grasp, local(time)) < 1e-12);
  }
  assert.deepEqual(centre(film.end), end);
});
