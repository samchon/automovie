import { PlaygroundBodies } from "@automovie/gallery/compute";
import { createProfileCompiler } from "./profileCompiler";
import type { IAutoMovieMotionHumanComposition, IAutoMovieMotionPerformance } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
} from "@automovie/motions";

import { admitted, origin, profileEntityLocation, type IProfileEntityPlan } from "./profile-entities/plan";

/** Compile a pause that carries the actor's walking destination into the wave. */
export function profileCompiledPause(): IProfileEntityPlan {
  const hold: IAutoMovieMotionHumanComposition<"hold"> = {
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, still: true }] } },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  };
  const track = AutoMovieMotionHumanChain.subject("a")
    .play({ id: "walk", location: profileEntityLocation, ...AutoMovieMotionHumanGait.walk({ to: { x: 0, y: 0, z: 2 } }) })
    .play({ id: "hold", name: "hold", location: profileEntityLocation, law: hold })
    .play({
      id: "wave",
      location: profileEntityLocation,
      ...AutoMovieMotionHumanEveryday.gesture({
        kind: "palmsTogether",
        site: { type: "world", transform: { position: { x: 0, y: 1.15, z: 2.3 }, rotation: origin.rotation } },
        hold: 0.6,
        approach: 0.35,
        retract: 0.35,
      }),
    });
  const source: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "profile-compiled-pause",
    location: profileEntityLocation,
    performers: [{
      id: "a",
      location: profileEntityLocation,
      seed: "lobby",
      source: {
        type: "spawn",
        subject: PlaygroundBodies.source("m1", "a"),
        frame: origin,
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: track.actions,
    }],
  };
  const compiler = createProfileCompiler();
  try {
    const performance = admitted(compiler.motion.author.prepare(source, { keypoints: ["a"] }));
    return {
      duration: performance.interval.end,
      read(time: number) {
        return admitted(performance.read({ filmSecond: time })).performers[0]!;
      },
    };
  } finally {
    compiler.close();
  }
}
