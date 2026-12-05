import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformer,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import assert from "node:assert/strict";

import {
  prepareBearPreparedToes,
} from "../../../../../packages/motions/src/internal/stair-contact/prepareBearPreparedToes";
import { prepareHumanFootOffset } from "../../../../../packages/motions/src/internal/jump/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../../../../../packages/motions/src/internal/foot-support/prepareHumanFootSockets";
import { preparePoseBones } from "../../../../../packages/motions/src/internal/body-kinematics/preparePoseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Keep the active distal toe socket on its authored pivot while a completed
 * walk blends into a stand. Heel, forefoot and absent contact goals retain
 * the entering toe offset.
 *
 * Scenarios:
 *
 * 1. Compare the displayed toe against the stand's own motion throughout the
 *    blend, at each boundary and before the cut on the original gait.
 * 2. Change the entering toe angle by five degrees in each direction.
 *    Read the correction for the bearing toe, heel and ball, and for an
 *    unloaded or absent contact.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies the affected gait-to-stand, the active toe's bearing socket and the contact controls.
 * @evidence contracts/development/testing.md#behavioral-verification Compares the native displayed toe with its incoming stand's actual foot trajectory during the blend and across both boundaries. Exercises unaffected contact cases using the same measured body and offset pose.
 * @evidence contracts/development/testing.md#independent-expectations The raw authored toe world point is the reference at each positive sample. Guard contacts are computed from the foot's separate heel and forefoot sockets or omit the contact or the bearing goal. The freely moving toe is read in the original gait.
 */
export async function test_motions_perform_toe_bearing(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const person: IAutoMovieMotionHumanPerformer = {
    subject: "d2",
    body,
    at: { x: 2, y: 0, z: 1.3 },
    yaw: 205,
    proficiency: { type: "level", level: "elite" },
  };
  const walk = AutoMovieMotionHumanChain.subject(person.subject)
    .play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 2.1 },
    })
    .play({
      name: "walk",
      anchor: "arrive",
      template: AutoMovieMotionHumanGait.walk,
      params: {
        to: { x: 1.4, y: 0, z: 2.7 },
        facing: { type: "yaw", yaw: 205 },
        pace: "normal",
      },
    });
  const timer = AutoMovieMotionHumanChain.subject("timer").play({
    name: "stand",
    template: AutoMovieMotionHumanEveryday.stand,
    params: { hold: 8 },
  });
  const cast: IAutoMovieMotionHumanPerformer[] = [
    person,
    { ...person, subject: "timer", at: { x: 13, y: 0, z: 0 }, yaw: 0 },
  ];
  const settled = new AutoMovieMotionHumanPerformance({
    seed: "court-witness",
    performers: cast,
    composition: walk
      .play({
        name: "stand",
        anchor: "settle",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 1.8 },
      })
      .with(timer).node,
    props: [],
  });
  const gaitOnly = new AutoMovieMotionHumanPerformance({
    seed: "court-witness",
    performers: cast,
    composition: walk.with(timer).node,
    props: [],
  });
  const stand = settled
    .segments(person.subject)
    .find((segment) => segment.id === "settle")!;
  assert.ok(stand.transition !== undefined);
  const boundary = stand.transition.cut;
  const blendEnd = boundary + stand.transition.duration;
  const sockets = prepareHumanFootSockets(body, "right");
  const bones = preparePoseBones(body);
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body);
  function toeAt(
    take: AutoMovieMotionHumanPerformance,
    seconds: number,
  ): IAutoMovieVector3 {
    return sockets(take.bones(person.subject)(seconds)).find(
      (socket) => socket.socket === "toe",
    )!.point;
  }
  const distance = AutoMovieEngineVector3.distance;
  const seconds = [boundary + 0.03, boundary + 0.07, boundary + 0.16];
  for (const time of seconds) {
    const raw = bones(pose(stand.composed.own(time)));
    const told = sockets(raw).find((socket) => socket.socket === "toe")!.point;
    assert.ok(distance(told, toeAt(settled, time)) < 1e-9);
  }
  for (const time of [boundary, blendEnd])
    assert.ok(
      distance(toeAt(settled, time - 1e-6), toeAt(settled, time + 1e-6)) < 2e-6,
    );
  // Choose two instants inside the first right-foot swing on the placed gait
  // clock. The walk's duration depends on its route and stride.
  const gait = gaitOnly
    .segments(person.subject)
    .find((segment) => segment.id === "arrive");
  assert.ok(gait !== undefined);
  const strike = gait.motion.events.find(
    ({ name }) => name === "rightHeelStrike1",
  );
  assert.ok(strike !== undefined);
  const lift = gait.motion.contacts.reduce((latest, contact) => {
    const end = contact.end * gait.motion.end;
    return contact.part === "rightFoot" &&
      contact.kind === "plant" &&
      end < strike.time
      ? Math.max(latest, end)
      : latest;
  }, 0);
  const swingStart = Math.max(gait.entryTime, gait.offset + lift);
  const swingEnd = gait.offset + strike.time;
  assert.ok(
    swingStart < swingEnd && swingEnd < boundary,
    `right-foot swing [${swingStart}, ${swingEnd}] precedes the cut at ${boundary} s`,
  );
  const quarter = (swingEnd - swingStart) / 4;
  const early = swingStart + quarter;
  const late = swingEnd - quarter;
  for (const time of [early, late])
    assert.ok(
      distance(toeAt(settled, time), toeAt(gaitOnly, time)) < 1e-9,
      `toe follows the original gait at ${time} s before the cut at ${boundary} s`,
    );
  assert.ok(
    distance(toeAt(gaitOnly, early), toeAt(gaitOnly, late)) > 0.03,
    `the right toe travels over 3 cm between ${early} s and ${late} s`,
  );

  const before = stand.composed.own(seconds[0]!);
  const toe = before.joints.rightToes!;
  const rightLeg = {
    point: { x: 0, y: 0, z: 0 },
    bend: { x: 0, y: 0, z: 1 },
    planted: true,
  };
  const bear = prepareBearPreparedToes(body);
  const toeContact = prepareHumanFootOffset(body, "right", "toe")(toe[0]);
  const bearing = { ...rightLeg, contact: toeContact };
  const unloaded = { ...bearing, planted: false };
  const controls = [
    rightLeg,
    unloaded,
    ...(["heel", "ball"] as const).map((socket) => ({
      ...rightLeg,
      contact: prepareHumanFootOffset(body, "right", socket)(toe[0]),
    })),
  ];
  for (const flexion of [-5, 5]) {
    const moved: [number, number, number] = [toe[0] + flexion, toe[1], toe[2]];
    const offset = {
      ...before,
      joints: { ...before.joints, rightToes: moved },
    };
    assert.equal(
      bear({ rightLeg: bearing }, before, offset).joints.rightToes,
      toe,
    );
    for (const control of controls)
      assert.equal(
        bear({ rightLeg: control }, before, offset).joints.rightToes,
        moved,
      );
    assert.equal(bear({}, before, offset).joints.rightToes, moved);
  }
}
