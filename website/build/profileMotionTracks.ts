import { FILM_FPS, SceneBuild } from "@automovie/gallery";
import { createProfileCompiler } from "./profileCompiler";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { admitted, origin, profileEntityLocation, type IProfileEntityPlan } from "./profile-entities/plan";

/** Record a moving actor once and replay its archived tracks at every film frame. */
export function profileMotionTracks(): IProfileEntityPlan {
  const { act, person, to } = SceneBuild;
  const seed: string = "archive-walk";
  const chains = admitted(PlaygroundChain.build({
    version: 3,
    seed,
    performers: [person("actor", "m1", 0, 0, 0, [act("walk", { to: to(0, 1.5) })])],
    mutuals: [],
  }));
  const source: IAutoMovieMotionPerformance = {
    type: "performance",
    id: "profile-motion-tracks",
    location: profileEntityLocation,
    performers: [{
      id: "actor",
      location: profileEntityLocation,
      seed,
      source: {
        type: "spawn",
        subject: PlaygroundBodies.source("m1", "actor"),
        frame: origin,
      },
      profile: { proficiency: { type: "level", level: "trained" } },
      actions: chains.get("actor")?.actions ?? [],
    }],
  };
  const compiler = createProfileCompiler();
  try {
    const recording = admitted(compiler.motion.query.record(
      source,
      [{ numerator: FILM_FPS, denominator: 1 }],
      { keypoints: ["actor"] },
    ));
    const replay = admitted(compiler.motion.query.replay(recording, recording.decoded[0]!));
    return {
      duration: replay.interval.end,
      read(time: number) {
        return admitted(replay.read({ filmSecond: time }));
      },
    };
  } finally {
    compiler.close();
  }
}
