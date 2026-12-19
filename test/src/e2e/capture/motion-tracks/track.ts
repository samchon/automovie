import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionPlaybackCompiler,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { motionHumanBody } from "../../../internal/human/motionHumanBody";

/** Bake a real standing performer and a prop that reuses its coordinate buffer. */
async function prepareTrack(): Promise<AutoMovieMotionPlaybackCompiler.IBakedTracks> {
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
  const input: AutoMovieMotionPlaybackCompiler.ITracksInput = {
    source: {
      performance,
      paths: { actor: "cast/actor" },
      start: 0.25,
      end: 0.5,
    },
    times: [0, 0.25, 0],
    props: ["ball"],
  };
  assert.throws(
    () => AutoMovieMotionPlaybackCompiler.bake({ ...input, times: [0.26] }),
    /outside/u,
  );
  const result: AutoMovieMotionPlaybackCompiler.IBakedTracks =
    AutoMovieMotionPlaybackCompiler.bake(input);
  buffer.position.x = 99;
  assert.deepEqual(
    result.samples[0]!.poses.actor,
    performance.pose("actor")(0.25),
  );
  assert.deepEqual(
    result.samples[1]!.poses.actor,
    performance.pose("actor")(0.5),
  );
  return result;
}

/** The host must await the archive before serializing its pose and verdict data. */
const track: Promise<AutoMovieMotionPlaybackCompiler.IBakedTracks> = prepareTrack();
export default track;
