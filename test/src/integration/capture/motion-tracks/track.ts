import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionTracks,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { isMainThread } from "node:worker_threads";

import { motionHumanBody } from "../../../internal/human/motionHumanBody";

/** Bake a real standing performer and a prop that reuses its coordinate buffer. */
async function prepareTrack(): Promise<AutoMovieMotionTracks.IBaked> {
  if (isMainThread) throw new Error("The motion module must execute in its own worker");
  const buffer: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const performance: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "archive",
    performers: [{
      subject: "actor",
      body: motionHumanBody("m-average"),
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    props: [{
      subject: "ball",
      frame: structuredClone(buffer),
      points: {},
      motion(t: number): IAutoMovieRigidTransform {
        buffer.position.x = t < 0.5 ? -1 : 1;
        return buffer;
      },
    }],
    composition: AutoMovieMotionHumanChain.subject("actor").play({
      name: "stand",
      template: AutoMovieMotionHumanEveryday.stand,
      params: { hold: 1 },
    }).node,
  });
  const input: AutoMovieMotionTracks.IInput = {
    source: { performance, paths: { actor: "cast/actor" }, start: 0.25, end: 0.5 },
    times: [0, 0.25, 0],
    props: ["ball"],
  };
  assert.throws(() => AutoMovieMotionTracks.bake({ ...input, times: [0.26] }), /outside/u);
  const result: AutoMovieMotionTracks.IBaked = AutoMovieMotionTracks.bake(input);
  buffer.position.x = 99;
  assert.deepEqual(result.samples[0]!.poses.actor, performance.pose("actor")(0.25));
  assert.deepEqual(result.samples[1]!.poses.actor, performance.pose("actor")(0.5));
  return result;
}

/** The worker must await the archive before serializing its pose and verdict data. */
const track: Promise<AutoMovieMotionTracks.IBaked> = prepareTrack();
export default track;
