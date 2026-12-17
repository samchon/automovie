import { PlaygroundBodies } from "@automovie/gallery/compute";
import type { IAutoMovieMotionHumanTemplate } from "@automovie/interface";
import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
} from "@automovie/motions";

import { admitted, origin, type IProfileEntityPlan } from "./profile-entities/plan";

/** Compile a pause that carries the actor's walking destination into the wave. */
export function profileCompiledPause(): IProfileEntityPlan {
  const hold: IAutoMovieMotionHumanTemplate = AutoMovieMotionCompiler.human<"hold">({
    type: "human",
    timing: { type: "sequence", props: { phases: [{ name: "hold", length: 1, still: true }] } },
    base: { type: "entered", props: {} },
    parts: [],
    policy: {},
  });
  const performance: AutoMovieMotionHumanPerformance = admitted(AutoMovieMotionHumanPerformance.prepare({
    seed: "lobby",
    performers: [{
      subject: "a", body: PlaygroundBodies.get("m1").body, at: origin.position, yaw: 0,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to: { x: 0, y: 0, z: 2 } } })
      .play({ name: "hold", template: hold, params: {} })
      .play({ name: "wave", template: AutoMovieMotionHumanEveryday.gesture, params: { kind: "wave", count: 3 } })
      .node,
  }));
  return { duration: performance.end, read: performance.pose("a") };
}
